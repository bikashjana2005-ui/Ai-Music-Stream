export interface SubscribedChannel {
  id: string;
  name: string;
  handle: string;
  avatar: string;
  subscribers: string;
  isCustom?: boolean;
}

export interface Track {
  id: string;
  title: string;
  channel: string;
  views: string;
  duration: string;
  aiMoodTags: string;
  genre?: string;
  publishedTime?: string;
  addedAt?: string;
  description?: string;
  likeCount?: string;
  commentCount?: string;
  isOfficial?: boolean;
  channelId?: string;
  thumbnail?: string;
  artist?: string;
  youtubeUrl?: string;
  hlsStreamUrl?: string;
  streamType?: 'youtube' | 'hls' | 'live';
  availableStreams?: any[];
  isMedia3?: boolean;
}

export interface YouTubeVideoMetadata {
  id: string;
  title: string;
  channel: string;
  channelId?: string;
  publishedAt?: string;
  description?: string;
  duration: string;
  views: string;
  likeCount?: string;
  commentCount?: string;
  tags?: string[];
  thumbnail?: string;
  isOfficial?: boolean;
  liveBroadcastContent?: string;
  source?: string;
}

export interface DownloadedTrack extends Track {
  downloadedAt: number;
  format: 'mp3' | 'mp4';
  quality: string;
}

export interface Playlist {
  id: string;
  name: string;
  description: string;
  tracks: Track[];
  createdAt: number;
}

export interface RealtimeComment {
  id: string;
  videoId: string;
  userId?: string;
  userName: string;
  userAvatar?: string;
  text: string;
  timestamp: number;
  likes: number;
  isOwner?: boolean;
}

export type TabType = 'home' | 'shorts' | 'subscriptions' | 'library' | 'downloads' | 'settings' | 'search' | 'tv';

export type PlayerEngine = 'youtube' | 'nocookie' | 'invidious' | 'piped' | 'embed' | 'youtube-nocookie' | 'media3';

export interface DownloadConfig {
  format: 'mp3' | 'mp4';
  quality: string;
}

export interface CloudflareConfig {
  enabled: boolean;
  dohResolver: boolean;
  edgeCaching: boolean;
  ultraLowLatency: boolean;
  edgeColo: string;
  latencyMs: number;
  cacheHitRate: number;
  shieldActive: boolean;
}

export interface YouTubeChannelProfile {
  id: string;
  title: string;
  customUrl?: string;
  description?: string;
  avatar: string;
  banner?: string;
  subscriberCount?: string;
  videoCount?: string;
  viewCount?: string;
  uploadsPlaylistId?: string;
  syncedAt?: string;
}

export interface YouTubeSyncSummary {
  channelSynced: boolean;
  channelName?: string;
  subscriptionsCount: number;
  playlistsCount: number;
  likedCount: number;
  historyCount: number;
  lastSyncedAt: string;
  autoSyncEnabled: boolean;
}

export interface YouTubeMobilePairing {
  pairCode: string;
  deviceName: string;
  connectedAt: number;
  lastActive: number;
  activeTrack?: Track | null;
  isPlaying?: boolean;
}

export interface YouTubeSearchTopic {
  id: string;
  title: string;
  category: string;
  icon?: string;
  badge?: string;
  query: string;
}
