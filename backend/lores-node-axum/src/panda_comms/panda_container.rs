use std::sync::Arc;
use thiserror::Error;
use tokio::sync::{Mutex, mpsc};
use tracing::{info, warn};

use lores_p2panda::{
    Credentials, IncomingOperation, PandaNodeError, RegionAdminTopic, RegionId, RegionTopic, RelayUrl, SubscriptionEvent, Topic,
    p2panda_core::{Hash, VerifyingKey, identity::VERIFYING_KEY_LEN},
    panda_node::{LogCount, OperationCountByAuthorAndTopic, PandaNode, PandaPublishError, RequiredNodeParams, SubscriptionError},
    topic_status::ConnectionStatus,
};

use crate::{api::auth_api::auth_backend::User, panda_comms::lores_events::NodeHeartbeatDataV1};

const NETWORK_PROTOCOL_GENERATION: u32 = 2;

pub struct NodeStatusSnapshot {
    pub topics: Vec<TopicStatusSnapshot>,
}

pub struct TopicStatusSnapshot {
    pub topic_hex: String,
    pub connections: Vec<PeerConnectionSnapshot>,
}

pub struct PeerConnectionSnapshot {
    pub node_id: String,
    pub status: &'static str,
}

use super::{
    event_encoding::{decode_lores_event, encode_lores_event_payload},
    lores_events::{LoResEvent, LoResEventHeader, LoResEventMetadataV1, LoResEventPayload},
};

#[derive(Default, Clone)]
pub struct NodeParams {
    pub credentials: Option<Credentials>,
    pub network_name: Option<String>,
    pub bootstrap_node_ids: Vec<VerifyingKey>,
}

#[derive(Debug, Error)]
pub enum PandaContainerError {
    #[error(transparent)]
    PandaNodeError(#[from] PandaNodeError),
}

#[derive(Debug, Error)]
pub enum PandaSubscriptionError {
    #[error(transparent)]
    SubscriptionError(#[from] SubscriptionError),
    #[error("Couldn't get node lock")]
    CouldntGetNodeLock(),
}

#[derive(Clone)]
pub struct PandaContainer {
    params: Arc<Mutex<NodeParams>>,
    node: Arc<Mutex<Option<Arc<PandaNode>>>>,
    lores_events_tx: mpsc::Sender<LoResEvent>,
}

impl PandaContainer {
    pub fn new(events_tx: mpsc::Sender<LoResEvent>) -> Self {
        let params = Arc::new(Mutex::new(NodeParams::default()));

        Self {
            params,
            node: Arc::new(Mutex::new(None)),
            lores_events_tx: events_tx,
        }
    }

    pub async fn get_params(&self) -> NodeParams {
        let params_lock = self.params.lock().await;
        params_lock.clone()
    }

    pub async fn set_network_name(&self, network_name: String) {
        let mut params_lock = self.params.lock().await;
        params_lock.network_name = Some(network_name);
    }

    pub async fn set_credentials(&self, credentials: Credentials) {
        let mut params_lock = self.params.lock().await;
        params_lock.credentials = Some(credentials);
    }

    pub async fn set_bootstrap_node_ids(&self, bootstrap_node_ids: Vec<VerifyingKey>) {
        let mut params_lock = self.params.lock().await;
        params_lock.bootstrap_node_ids = bootstrap_node_ids;
    }

    pub async fn start(&self, operations_database_url: &str) -> Result<(), PandaContainerError> {
        info!("Starting client");

        let params = self.get_params().await;

        let credentials: Option<Credentials> = params.credentials;
        let network_name: Option<String> = params.network_name;
        let boostrap_node_ids: Vec<VerifyingKey> = params.bootstrap_node_ids;

        if credentials.is_none() {
            info!("P2Panda: No credentials found, not starting network");
            return Ok(());
        }

        if network_name.is_none() {
            info!("P2Panda: No network name found, not starting network");
            return Ok(());
        }

        let credentials = credentials.unwrap();
        let network_name = network_name.unwrap();

        self.start_for(credentials, network_name, &boostrap_node_ids, operations_database_url)
            .await?;

        Ok(())
    }

    async fn start_for(
        &self,
        credentials: Credentials,
        network_name: String,
        boostrap_node_ids: &[VerifyingKey],
        operations_database_url: &str,
    ) -> Result<(), PandaNodeError> {
        let network_id = Hash::digest(format!("{network_name}:gen{NETWORK_PROTOCOL_GENERATION}").as_bytes());

        let required_params = RequiredNodeParams {
            credentials,
            network_id,
            bootstrap_node_ids: boostrap_node_ids.to_owned(),
            relay_url: None,
        };

        let panda_node = Arc::new(PandaNode::new(&required_params, operations_database_url).await?);

        {
            let mut node_lock = self.node.lock().await;
            *node_lock = Some(panda_node);
        }

        info!("P2Panda: Node started. Network name: {}", network_name);

        Ok(())
    }

    pub async fn is_started(&self) -> bool {
        let node = self.node.lock().await;
        node.is_some()
    }

    /// Returns a clone of the shared node handle, suitable for passing to
    /// [`lores_p2panda_server::PandaPublishService`].
    pub fn node_arc(&self) -> Arc<Mutex<Option<Arc<PandaNode>>>> {
        self.node.clone()
    }

    pub async fn get_public_key(&self) -> Result<VerifyingKey, Box<dyn std::error::Error>> {
        let params_lock = self.params.lock().await;
        match params_lock.credentials {
            Some(ref credentials) => Ok(credentials.verifying_key()),
            None => Err("Credentials not set".into()),
        }
    }

    pub async fn replay_all_regions(&self) -> Result<usize, PandaSubscriptionError> {
        let node_lock = self.node.lock().await;
        let node = match node_lock.as_ref() {
            Some(node) => node.clone(),
            None => return Err(PandaSubscriptionError::CouldntGetNodeLock()),
        };
        drop(node_lock);

        let region_ids = node.get_regions().await;
        let count = region_ids.len();

        for region_id in region_ids {
            let admin_topic = RegionAdminTopic::new(region_id);
            let (incoming_tx, mut incoming_rx) = mpsc::channel::<SubscriptionEvent>(32);
            // Scoped per topic: cursor names are keyed globally by name alone,
            // not by (topic, name), so reusing one name across topics would
            // corrupt their replay positions.
            let cursor_name = format!("local-rebuild:{}", admin_topic.p2panda_topic().to_hex());
            node.replay_region_topic_as(&admin_topic, cursor_name, incoming_tx).await?;

            let events_tx = self.lores_events_tx.clone();
            tokio::spawn(async move {
                while let Some(event) = incoming_rx.recv().await {
                    let SubscriptionEvent::Operation(incoming) = event else {
                        continue;
                    };
                    match Self::decode_incoming_to_lores_event(*incoming) {
                        Ok(lores_event) => {
                            if events_tx.send(lores_event).await.is_err() {
                                break;
                            }
                        }
                        Err(e) => {
                            warn!("Failed to decode LoResEvent during replay: {}", e);
                        }
                    }
                }
            });
        }

        Ok(count)
    }

    pub async fn join_region(&self, region_id: RegionId) -> Result<Topic, PandaSubscriptionError> {
        let admin_topic = RegionAdminTopic::new(region_id.clone());
        self.subscribe(&admin_topic).await?;

        let node_lock = self.node.lock().await;
        if let Some(node) = node_lock.as_ref() {
            node.register_region(region_id).await;
        }
        drop(node_lock);

        Ok(admin_topic.p2panda_topic())
    }

    pub async fn subscribe<T: RegionTopic>(&self, region_topic: &T) -> Result<(), PandaSubscriptionError> {
        let node_lock = self.node.lock().await;
        let node = match node_lock.as_ref() {
            Some(node) => node.clone(),
            None => return Err(PandaSubscriptionError::CouldntGetNodeLock()),
        };
        drop(node_lock);

        let (incoming_tx, mut incoming_rx) = mpsc::channel::<IncomingOperation>(32);

        node.subscribe_to_region_topic(region_topic, incoming_tx).await?;

        let events_tx = self.lores_events_tx.clone();
        tokio::spawn(async move {
            while let Some(incoming) = incoming_rx.recv().await {
                match Self::decode_incoming_to_lores_event(incoming) {
                    Ok(lores_event) => {
                        if events_tx.send(lores_event).await.is_err() {
                            break;
                        }
                    }
                    Err(e) => {
                        warn!("Failed to decode LoResEvent from operation: {}", e);
                    }
                }
            }
        });

        Ok(())
    }

    pub async fn publish_heartbeat(&self) -> Result<(), PandaPublishError> {
        let event_payload = LoResEventPayload::NodeHeartbeat(NodeHeartbeatDataV1 {});

        let metadata = LoResEventMetadataV1 { node_steward_id: None };
        let encoded_payload =
            encode_lores_event_payload(event_payload, metadata).map_err(|e| PandaPublishError::AppError(format!("Encoding error: {e}")))?;

        let node_lock = self.node.lock().await;
        let node = match node_lock.as_ref() {
            Some(node) => node.clone(),
            None => return Err(PandaPublishError::NodeNotStarted),
        };
        drop(node_lock);
        PandaNode::start_heartbeat_publication(node, encoded_payload).await?;

        Ok(())
    }

    pub async fn publish_persisted(
        &self,
        region_topic: &RegionAdminTopic,
        event_payload: LoResEventPayload,
        current_user: Option<User>,
    ) -> Result<(), PandaPublishError> {
        let node_lock = self.node.lock().await;
        let node = match node_lock.as_ref() {
            Some(node) => node.clone(),
            None => return Err(PandaPublishError::NodeNotStarted),
        };
        drop(node_lock);

        let node_steward_id = match current_user {
            Some(user) if user.is_node_steward() => Some(user.id.clone()),
            _ => None,
        };
        let metadata = LoResEventMetadataV1 { node_steward_id };
        let encoded_payload =
            encode_lores_event_payload(event_payload, metadata).map_err(|e| PandaPublishError::AppError(format!("Encoding error: {e}")))?;

        node.publish_to_region_topic(region_topic, encoded_payload).await?;

        Ok(())
    }

    fn decode_incoming_to_lores_event(incoming: IncomingOperation) -> Result<LoResEvent, anyhow::Error> {
        let lores_header = LoResEventHeader {
            author_node_id: incoming.author.to_hex(),
            region_id: Some(incoming.topic.to_bytes().into()),
            timestamp: incoming.received_timestamp,
            operation_id: incoming.operation_id,
        };

        decode_lores_event(lores_header, &incoming.bytes)
    }

    pub async fn get_log_counts(&self) -> Result<Vec<LogCount>, anyhow::Error> {
        let node_lock = self.node.lock().await;
        let node = match node_lock.as_ref() {
            Some(node) => node.clone(),
            None => return Err(anyhow::anyhow!("Node not started")),
        };
        drop(node_lock);

        node.get_log_counts()
            .await
            .map_err(|e| anyhow::anyhow!("Error finding log count: {}", e))
    }

    pub async fn get_operation_counts_by_topic(&self) -> Result<Vec<OperationCountByAuthorAndTopic>, anyhow::Error> {
        let node_lock = self.node.lock().await;
        let node = match node_lock.as_ref() {
            Some(node) => node.clone(),
            None => return Err(anyhow::anyhow!("Node not started")),
        };
        drop(node_lock);

        node.get_operation_counts_by_topic()
            .await
            .map_err(|e| anyhow::anyhow!("Error querying operation counts: {}", e))
    }

    pub async fn get_node_status(&self) -> Option<NodeStatusSnapshot> {
        let node_lock = self.node.lock().await;
        let node = node_lock.as_ref()?.clone();
        drop(node_lock);

        let node_status = node.get_node_status().await;
        let node_status = node_status.read().await;

        let mut topics = Vec::new();
        for (topic, topic_status) in node_status.topics() {
            let topic_status = topic_status.read().await;
            let connections = topic_status
                .connections()
                .iter()
                .map(|(key, status)| PeerConnectionSnapshot {
                    node_id: key.to_hex(),
                    status: match status {
                        ConnectionStatus::Unknown => "Unknown",
                        ConnectionStatus::Syncing => "Syncing",
                        ConnectionStatus::Connected => "Connected",
                        ConnectionStatus::SyncFailed => "SyncFailed",
                    },
                })
                .collect();
            topics.push(TopicStatusSnapshot {
                topic_hex: topic.to_hex(),
                connections,
            });
        }

        Some(NodeStatusSnapshot { topics })
    }

    /// Validates the node ID, inserts the bootstrap peer into the running node
    /// when it is already started, and saves it to params so it will be used on
    /// the next restart as well.
    pub async fn add_bootstrap_node(&self, bootstrap_node_id_hex: &str, relay_url: Option<RelayUrl>) -> Result<(), anyhow::Error> {
        let node_id = build_public_key_from_hex(bootstrap_node_id_hex).map_err(|e| anyhow::anyhow!("Invalid bootstrap node ID: {}", e))?;

        {
            let node_lock = self.node.lock().await;
            if let Some(node) = node_lock.as_ref() {
                node.insert_bootstrap(node_id, relay_url)
                    .await
                    .map_err(|e| anyhow::anyhow!("Failed to insert bootstrap node at runtime: {}", e))?;
            }
        }

        let mut params_lock = self.params.lock().await;
        if !params_lock.bootstrap_node_ids.contains(&node_id) {
            params_lock.bootstrap_node_ids.push(node_id);
        }

        Ok(())
    }

    pub async fn clear_address_book(&self) -> Result<(), PandaContainerError> {
        let node_lock = self.node.lock().await;
        let node = match node_lock.as_ref() {
            Some(node) => node.clone(),
            None => return Err(PandaContainerError::PandaNodeError(PandaNodeError::ServerError)),
        };
        drop(node_lock);

        node.clear_node_infos()
            .await
            .map_err(|e| PandaContainerError::PandaNodeError(PandaNodeError::Database(e)))
    }
}

pub fn build_public_key_from_hex(key_hex: &str) -> Result<VerifyingKey, anyhow::Error> {
    let key_bytes = hex::decode(key_hex).map_err(|_| anyhow::anyhow!("Invalid hex string"))?;
    let key_byte_array: [u8; VERIFYING_KEY_LEN] = key_bytes.try_into().map_err(|_| anyhow::anyhow!("Invalid public key length"))?;
    VerifyingKey::from_bytes(&key_byte_array).map_err(|_| anyhow::anyhow!("Invalid public key"))
}
