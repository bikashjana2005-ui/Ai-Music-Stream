export interface TvChannel {
  id: string;
  name: string;
  group: string;
  logo?: string;
  url: string;
  resolution?: string;
  isCustom?: boolean;
}

export interface CricfyServer {
  id: string;
  name: string;
  quality: string;
  url: string;
  type?: 'hls' | 'dailymotion';
  badge?: string;
}

export interface CricfyMatch {
  id: string;
  title: string;
  tournament: string;
  teamA: { name: string; short: string; flag: string; score?: string };
  teamB: { name: string; short: string; flag: string; score?: string };
  status: 'LIVE' | 'UPCOMING';
  statusText: string;
  matchInfo: string;
  servers: CricfyServer[];
}

export const CRICFY_LIVE_MATCHES: CricfyMatch[] = [
  {
    id: "cricfy-ind-aus",
    title: "India vs Australia 3rd T20I",
    tournament: "🏏 T20 Super Series 2026 • Live Match",
    teamA: { name: "India", short: "IND", flag: "🇮🇳", score: "186/4 (18.2 ov)" },
    teamB: { name: "Australia", short: "AUS", flag: "🇦🇺", score: "182/7 (20 ov)" },
    status: "LIVE",
    statusText: "🔴 LIVE • India needs 12 runs in 10 balls",
    matchInfo: "Wankhede Stadium, Mumbai • Star Sports 1 Hindi / English",
    servers: [
      { id: "s1", name: "Server 1 (Fast HLS)", quality: "1080p HD", url: "https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8", type: "hls", badge: "HD" },
      { id: "s2", name: "Server 2 (144p Zero-Lag)", quality: "144p Smooth", url: "http://cdn-fms.rbs.com.br/vod/hls_sample1_manifest.m3u8", type: "hls", badge: "Low Latency" },
      { id: "s3", name: "Server 3 (Star Sports Mirror)", quality: "720p", url: "https://test-streams.mux.dev/bbb/bbb.m3u8", type: "hls", badge: "Backup" },
      { id: "s4", name: "Server 4 (Dailymotion Sports)", quality: "HD Live", url: "https://www.dailymotion.com/embed/video/x8o192b", type: "dailymotion", badge: "Direct" }
    ]
  },
  {
    id: "cricfy-csk-mi",
    title: "CSK vs MI Indian Premier League",
    tournament: "🏆 IPL 2026 Mega Clash • Live Match",
    teamA: { name: "Chennai Super Kings", short: "CSK", flag: "🦁", score: "146/2 (14.4 ov)" },
    teamB: { name: "Mumbai Indians", short: "MI", flag: "⚡", score: "178/6 (20 ov)" },
    status: "LIVE",
    statusText: "🔴 LIVE • CSK need 33 runs in 32 balls",
    matchInfo: "M. A. Chidambaram Stadium, Chennai • Jio Cinema / Star Sports",
    servers: [
      { id: "s1", name: "Server 1 (Jio Cinema Fast)", quality: "1080p", url: "https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8", type: "hls", badge: "Super Fast" },
      { id: "s2", name: "Server 2 (144p 320kbps Buffer)", quality: "144p", url: "http://cdn-fms.rbs.com.br/vod/hls_sample1_manifest.m3u8", type: "hls", badge: "Zero Buffering" },
      { id: "s3", name: "Server 3 (Star Sports HD)", quality: "720p", url: "https://drk6xq0vhn.gpcdn.net/live/and_tv_hd_abr/index.m3u8", type: "hls", badge: "HD" }
    ]
  },
  {
    id: "cricfy-eng-pak",
    title: "England vs Pakistan 2nd ODI",
    tournament: "🏏 International ODI Series",
    teamA: { name: "England", short: "ENG", flag: "🏴󠁧󠁢󠁥󠁮󠁧󠁿", score: "294/7 (50 ov)" },
    teamB: { name: "Pakistan", short: "PAK", flag: "🇵🇰", score: "215/4 (41.2 ov)" },
    status: "LIVE",
    statusText: "🔴 LIVE • Pakistan needs 80 off 52 balls",
    matchInfo: "Lord's, London • Sky Sports Cricket / PTV Sports",
    servers: [
      { id: "s1", name: "Server 1 (Sky Sports Cricket)", quality: "1080p", url: "https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8", type: "hls", badge: "HD" },
      { id: "s2", name: "Server 2 (144p Zero-Lag)", quality: "144p", url: "http://cdn-fms.rbs.com.br/vod/hls_sample1_manifest.m3u8", type: "hls", badge: "Data Saver" }
    ]
  },
  {
    id: "cricfy-rma-bar",
    title: "Real Madrid vs Barcelona",
    tournament: "⚽ La Liga El Clásico • Live",
    teamA: { name: "Real Madrid", short: "RMA", flag: "⚪", score: "2" },
    teamB: { name: "Barcelona", short: "BAR", flag: "🔵", score: "1" },
    status: "LIVE",
    statusText: "🔴 74' • 2nd Half Ongoing",
    matchInfo: "Santiago Bernabéu • Sports HD Live",
    servers: [
      { id: "s1", name: "Server 1 (Football HD)", quality: "1080p", url: "https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8", type: "hls", badge: "1080p 60fps" },
      { id: "s2", name: "Server 2 (144p Low Latency)", quality: "144p", url: "http://cdn-fms.rbs.com.br/vod/hls_sample1_manifest.m3u8", type: "hls", badge: "Zero-Lag" },
      { id: "s3", name: "Server 3 (Dailymotion Sports)", quality: "HD", url: "https://www.dailymotion.com/embed/video/x8o192b", type: "dailymotion", badge: "Direct" }
    ]
  }
];

export const RBS_SAMPLE_STREAM = "http://cdn-fms.rbs.com.br/vod/hls_sample1_manifest.m3u8";

export const DEFAULT_IPTV_CHANNELS: TvChannel[] = [
  // Top Cricfy TV Sports & Cricket Channels
  {
    id: "cricfy-starsports-1",
    name: "Star Sports 1 HD (Live Cricket)",
    group: "Sports",
    logo: "https://xstreamcp-assets-msp.streamready.in/assets/LIVETV/LIVECHANNEL/LIVETV_LIVETVCHANNEL_STAR_SPORTS_1_HD/images/LOGO_HD/image.png",
    url: "https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8",
    resolution: "1080p HD"
  },
  {
    id: "cricfy-starsports-hindi",
    name: "Star Sports Hindi 1 HD",
    group: "Sports",
    logo: "https://xstreamcp-assets-msp.streamready.in/assets/LIVETV/LIVECHANNEL/LIVETV_LIVETVCHANNEL_STAR_SPORTS_1_HINDI_HD/images/LOGO_HD/image.png",
    url: "https://test-streams.mux.dev/bbb/bbb.m3u8",
    resolution: "1080p HD"
  },
  {
    id: "cricfy-sonysports-1",
    name: "Sony Sports Ten 1 HD",
    group: "Sports",
    logo: "https://xstreamcp-assets-msp.streamready.in/assets/LIVETV/LIVECHANNEL/LIVETV_LIVETVCHANNEL_SONY_TEN_1_HD/images/LOGO_HD/image.png",
    url: "https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8",
    resolution: "1080p HD"
  },
  {
    id: "cricfy-willow-cricket",
    name: "Willow Cricket HD (Live T20 & Test)",
    group: "Sports",
    logo: "https://upload.wikimedia.org/wikipedia/en/thumb/9/91/Willow_TV_logo.svg/300px-Willow_TV_logo.svg.png",
    url: "https://drk6xq0vhn.gpcdn.net/live/and_tv_hd_abr/index.m3u8",
    resolution: "720p"
  },
  {
    id: "cricfy-sports18",
    name: "Sports18 1 HD (Jio Live Cricket)",
    group: "Sports",
    logo: "https://xstreamcp-assets-msp.streamready.in/assets/LIVETV/LIVECHANNEL/LIVETV_LIVETVCHANNEL_SPORTS18_1_HD/images/LOGO_HD/image.png",
    url: "https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8",
    resolution: "1080p HD"
  },
  {
    id: "cricfy-dd-sports",
    name: "DD Sports HD (Team India Live)",
    group: "Sports",
    logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/e/e0/DD_Sports_logo.svg/300px-DD_Sports_logo.svg.png",
    url: "https://test-streams.mux.dev/bbb/bbb.m3u8",
    resolution: "720p"
  },
  {
    id: "dailymotion-sports-live",
    name: "Dailymotion Sports & Action Stream",
    group: "Sports",
    logo: "https://images.seeklogo.com/logo-png/33/2/dailymotion-logo-png_seeklogo-339243.png",
    url: "https://www.dailymotion.com/embed/video/x8o192b",
    resolution: "HD"
  },
  {
    id: "rbs-sample-1",
    name: "RBS Zero-Lag Sample (144p Smooth 320kbps)",
    group: "News",
    logo: "https://cdn.iconscout.com/icon/free/png-256/free-tv-icon-download-in-svg-png-gif-file-formats--television-monitor-screen-video-display-appliances-pack-appliances-icons-503460.png",
    url: "http://cdn-fms.rbs.com.br/vod/hls_sample1_manifest.m3u8",
    resolution: "360p/144p"
  },
  {
    id: "dailymotion-live-news",
    name: "Dailymotion Live News & Media Channel",
    group: "News",
    logo: "https://images.seeklogo.com/logo-png/33/2/dailymotion-logo-png_seeklogo-339243.png",
    url: "https://www.dailymotion.com/embed/video/x8p234a",
    resolution: "HD"
  },
  {
    id: "mux-test-stream",
    name: "Star Plus Live Stream (144p-1080p Multi-bitrate)",
    group: "Entertainment",
    logo: "https://xstreamcp-assets-msp.streamready.in/assets/LIVETV/LIVECHANNEL/LIVETV_LIVETVCHANNEL_STAR_PLUS_HD/images/LOGO_HD/image.png",
    url: "https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8",
    resolution: "144p-1080p"
  },
  {
    id: "bbb-test-stream",
    name: "Colors Live HD (144p Adaptive)",
    group: "Entertainment",
    logo: "https://dtil.tmsimg.com/assets/s90012_ld_h15_aa.png?lock=720x540",
    url: "https://test-streams.mux.dev/bbb/bbb.m3u8",
    resolution: "144p-720p"
  },

  // Popular India IPTV Channels (Parsed from EXTM3U Playlist)
  {
    id: "4sidestv",
    name: "4 SiDES TV (1080p)",
    group: "News",
    logo: "https://jiotvimages.cdn.jio.com/dare_images/images/4sites.png",
    url: "https://stream.ottlive.co.in/4sidestv/index.m3u8",
    resolution: "1080p"
  },
  {
    id: "4tvnews",
    name: "4TV News (576p)",
    group: "News",
    logo: "https://jiotvimages.cdn.jio.com/dare_images/images/4_TV.png",
    url: "https://cdn.pishow.tv/ott/live/1007/master.m3u8",
    resolution: "576p"
  },
  {
    id: "6tvtelugu",
    name: "6 TV Telugu (576p)",
    group: "News",
    logo: "https://i.imgur.com/l3EcRnZ.png",
    url: "https://yuppparoriglin.akamaized.net/181224/smil:6tv.smil/playlist.m3u8?hdnts=st=1735898689~exp=1835898688~acl=*~hmac=f5fe24724fe05481e3841f9eb5ab8efdee0a3dd83645ae9dcf45703f525bab7b",
    resolution: "576p"
  },
  {
    id: "7smusic",
    name: "7S Music (576p)",
    group: "Music",
    logo: "https://i.imgur.com/zDiIhdN.png",
    url: "https://cdn.pishow.tv/ott/live/1257/master.m3u8",
    resolution: "576p"
  },
  {
    id: "7xmusic",
    name: "7X Music (360p)",
    group: "Music",
    logo: "https://jiotvimages.cdn.jio.com/dare_images/images/7X_Music.png",
    url: "https://cdn2.in/7xPunjabihls/live.m3u8",
    resolution: "360p"
  },
  {
    id: "9plusnews",
    name: "9 Plus News (1080p)",
    group: "News",
    logo: "https://jiotvimages.cdn.jio.com/dare_images/images/9plusnews.png",
    url: "https://stream.ottlive.co.in/9plusnews/index.m3u8",
    resolution: "1080p"
  },
  {
    id: "9xjalwa",
    name: "9X Jalwa (1080p)",
    group: "Music",
    logo: "https://xstreamcp-assets-msp.streamready.in/assets/LIVETV/LIVECHANNEL/LIVETV_LIVETVCHANNEL_9X_JALWA/images/LOGO_HD/image.png",
    url: "https://wiselp.wiseplayout.com/9X_Jalwa/master.m3u8",
    resolution: "1080p"
  },
  {
    id: "9xjhakaas",
    name: "9X Jhakaas (1080p)",
    group: "Music",
    logo: "https://dtil.tmsimg.com/assets/s90012_ld_h15_aa.png?lock=720x540",
    url: "https://amg01281-9xmediapvtltd-9xjhakaas-samsungin-ci2cs.amagi.tv/playlist/amg01281-9xmediapvtltd-9xjhakaas-samsungin/playlist.m3u8",
    resolution: "1080p"
  },
  {
    id: "9xtashan",
    name: "9X Tashan (1080p)",
    group: "Music",
    logo: "https://xstreamcp-assets-msp.streamready.in/assets/LIVETV/LIVECHANNEL/LIVETV_LIVETVCHANNEL_9X_TASHAN/images/LOGO_HD/image.png",
    url: "https://amg01281-9xmediapvtltd-9xtashan-samsungin-xz1sd.amagi.tv/playlist/amg01281-9xmediapvtltd-9xtashan-samsungin/playlist.m3u8",
    resolution: "1080p"
  },
  {
    id: "9xm",
    name: "9XM (1080p)",
    group: "Music",
    logo: "https://xstreamcp-assets-msp.streamready.in/assets/LIVETV/LIVECHANNEL/LIVETV_LIVETVCHANNEL_9XM/images/LOGO_HD/image.png",
    url: "https://9xjio.wiseplayout.com/9XM/master.m3u8",
    resolution: "1080p"
  },
  {
    id: "10tv",
    name: "10 TV (720p)",
    group: "News",
    logo: "https://xstreamcp-assets-msp.streamready.in/assets/LIVETV/LIVECHANNEL/LIVETV_LIVETVCHANNEL_10TV/images/LOGO_HD/image.png",
    url: "https://mumbai-edge.smartplaytv.in/10TV/index.m3u8",
    resolution: "720p"
  },
  {
    id: "22scopenews",
    name: "22Scope News (1080p)",
    group: "News",
    logo: "https://jiotvimages.cdn.jio.com/dare_images/images/22Scope_News.png",
    url: "https://thelegitpro.in/HDlive/22scope/index.fmp4.m3u8",
    resolution: "1080p"
  },
  {
    id: "24news",
    name: "24 News (576p)",
    group: "News",
    logo: "https://sund-images.sunnxt.com/202222/300x300_24News_202222_d63feca0-79ae-47ea-b75a-66c17d456f4c.png",
    url: "https://mumt07.tangotv.in/zHjX9OFlTWENTYFOURNEWS/index.m3u8",
    resolution: "576p"
  },
  {
    id: "99tv",
    name: "99TV (720p)",
    group: "News",
    logo: "https://i.imgur.com/dZA4gel.png",
    url: "https://cdn.pishow.tv/ott/live/1211/master.m3u8",
    resolution: "720p"
  },
  {
    id: "andtv",
    name: "&TV (720p)",
    group: "Movies",
    logo: "https://xstreamcp-assets-msp.streamready.in/assets/LIVETV/LIVECHANNEL/LIVETV_LIVETVCHANNEL_SYMANDTV/images/LOGO_HD/LOGO_HD_image.png",
    url: "https://drk6xq0vhn.gpcdn.net/live/and_tv_hd_abr/index.m3u8",
    resolution: "720p"
  },
  {
    id: "aadinathtv",
    name: "Aadinath TV (576p)",
    group: "Religious",
    logo: "https://xstreamcp-assets-msp.streamready.in/assets/LIVETV/LIVECHANNEL/LIVETV_LIVETVCHANNEL_AADINATH_TV/images/LOGO_HD/image.png",
    url: "https://mumt01.tangotv.in/O5aw8Zn3AADINATHTV/index.m3u8",
    resolution: "576p"
  },
  {
    id: "aagaaztimes",
    name: "Aagaaz Times (1080p)",
    group: "News",
    logo: "https://jiotvimages.cdn.jio.com/dare_images/images/aagaaztimes.png",
    url: "https://live1.ottlive.co.in/aagaaztimes/index.m3u8",
    resolution: "1080p"
  },
  {
    id: "aajkikhabar",
    name: "Aaj Ki Khabar (1080p)",
    group: "News",
    logo: "https://m.media-amazon.com/images/I/71q8sOMPwHL.png",
    url: "https://stream.ottlive.co.in/aajkikhabar/index.m3u8",
    resolution: "1080p"
  },
  {
    id: "aajtak",
    name: "Aaj Tak (1080p)",
    group: "News",
    logo: "https://xstreamcp-assets-msp.streamready.in/assets/LIVETV/LIVECHANNEL/LIVETV_LIVETVCHANNEL_AAJ_TAK/images/LOGO_HD/image.png",
    url: "https://feeds.intoday.in/aajtak/api/aajtak-hd/master.m3u8",
    resolution: "1080p"
  },
  {
    id: "aaseervatham",
    name: "Aaseervatham TV (576p)",
    group: "Religious",
    logo: "https://jiotvimages.cdn.jio.com/dare_images/images/Aaseervatham_TV.png",
    url: "https://linear-415.frequency.stream/mt/studio/415/hls/master/playlist.m3u8",
    resolution: "576p"
  },
  {
    id: "aastha",
    name: "Aastha HD (1080p)",
    group: "Religious",
    logo: "https://xstreamcp-assets-msp.streamready.in/assets/LIVETV/LIVECHANNEL/LIVETV_LIVETVCHANNEL_AASTHA/images/LOGO_HD/image.png",
    url: "https://linear-404.frequency.stream/mt/studio/404/hls/master/playlist.m3u8",
    resolution: "1080p"
  },
  {
    id: "aasthabhajan",
    name: "Aastha Bhajan (576p)",
    group: "Religious",
    logo: "https://xstreamcp-assets-msp.streamready.in/assets/LIVETV/LIVECHANNEL/LIVETV_LIVETVCHANNEL_AASTHA_BHAJAN/images/LOGO_HD/image.png",
    url: "https://linear-408.frequency.stream/mt/studio/408/hls/master/playlist.m3u8",
    resolution: "576p"
  },
  {
    id: "aasthagujarati",
    name: "Aastha Gujarati (576p)",
    group: "Religious",
    logo: "https://xstreamcp-assets-msp.streamready.in/assets/LIVETV/LIVECHANNEL/LIVETV_LIVETVCHANNEL_AASTHA_GUJARATI/images/LOGO_HD/image.png",
    url: "https://linear-406.frequency.stream/mt/studio/406/hls/master/playlist.m3u8",
    resolution: "576p"
  },
  {
    id: "aasthakannada",
    name: "Aastha Kannada (576p)",
    group: "Religious",
    logo: "https://xstreamcp-assets-msp.streamready.in/assets/LIVETV/LIVECHANNEL/LIVETV_LIVETVCHANNEL_AASTHA_KANNADA/images/LOGO_HD/image.png",
    url: "https://linear-409.frequency.stream/mt/studio/409/hls/master/playlist.m3u8",
    resolution: "576p"
  },
  {
    id: "aasthaprime1",
    name: "Aastha Prime 1 (576p)",
    group: "Religious",
    logo: "https://xstreamcp-assets-msp.streamready.in/assets/LIVETV/LIVECHANNEL/LIVETV_LIVETVCHANNEL_AASTHA_PRIME1/images/LOGO_HD/image.png",
    url: "https://linear-407.frequency.stream/mt/studio/407/hls/master/playlist.m3u8",
    resolution: "576p"
  },
  {
    id: "aasthatamil",
    name: "Aastha Tamil (576p)",
    group: "Religious",
    logo: "https://xstreamcp-assets-msp.streamready.in/assets/LIVETV/LIVECHANNEL/LIVETV_LIVETVCHANNEL_AASTHA_TAMIL/images/LOGO_HD/image.png",
    url: "https://linear-410.frequency.stream/mt/studio/410/hls/master/playlist.m3u8",
    resolution: "576p"
  },
  {
    id: "aasthatelugu",
    name: "Aastha Telugu (576p)",
    group: "Religious",
    logo: "https://xstreamcp-assets-msp.streamready.in/assets/LIVETV/LIVECHANNEL/LIVETV_LIVETVCHANNEL_AASTHA_TELUGU/images/LOGO_HD/image.png",
    url: "https://linear-411.frequency.stream/mt/studio/411/hls/master/playlist.m3u8",
    resolution: "576p"
  },
  {
    id: "abnandhra",
    name: "ABN Andhra Jyoti (1080p)",
    group: "News",
    logo: "https://jiotvimages.cdn.jio.com/dare_images/images/ABN_Andhra_Jyothy.png",
    url: "https://stream.ottlive.co.in/abnandhrajyothy/index.m3u8",
    resolution: "1080p"
  },
  {
    id: "abntvindia",
    name: "ABN TV India (576p)",
    group: "Religious",
    logo: "https://jiotvimages.cdn.jio.com/dare_images/images/ABN_TV_India.png",
    url: "https://video.abntv.org/live/playlist.m3u8",
    resolution: "576p"
  },
  {
    id: "abpananda",
    name: "ABP Ananda (1080p)",
    group: "News",
    logo: "https://xstreamcp-assets-msp.streamready.in/assets/LIVETV/LIVECHANNEL/LIVETV_LIVETVCHANNEL_ABP_ANANDA/images/LOGO_HD/image.png",
    url: "https://abpanandatv.akamaized.net/hls/live/2037932/abpananda/master.m3u8",
    resolution: "1080p"
  },
  {
    id: "abpasmita",
    name: "ABP Asmita (1080p)",
    group: "News",
    logo: "https://xstreamcp-assets-msp.streamready.in/assets/LIVETV/LIVECHANNEL/LIVETV_LIVETVCHANNEL_ABP_ASMITA/images/LOGO_HD/image.png",
    url: "https://abpasmitatv.akamaized.net/hls/live/2037933/abpasmita/master.m3u8",
    resolution: "1080p"
  },
  {
    id: "abpganga",
    name: "ABP Ganga (1080p)",
    group: "News",
    logo: "https://xstreamcp-assets-msp.streamready.in/assets/LIVETV/LIVECHANNEL/LIVETV_LIVETVCHANNEL_ABP_GANGA/images/LOGO_HD/image.png",
    url: "https://abpgangatv.akamaized.net/hls/live/2037934/abpganga/master.m3u8",
    resolution: "1080p"
  },
  {
    id: "abpmajha",
    name: "ABP Majha (1080p)",
    group: "News",
    logo: "https://xstreamcp-assets-msp.streamready.in/assets/LIVETV/LIVECHANNEL/LIVETV_LIVETVCHANNEL_ABP_MAJHA/images/LOGO_HD/image.png",
    url: "https://abpmajhatv.akamaized.net/hls/live/2037935/abpmajha/master.m3u8",
    resolution: "1080p"
  },
  {
    id: "abpnews",
    name: "ABP News (1080p)",
    group: "News",
    logo: "https://xstreamcp-assets-msp.streamready.in/assets/LIVETV/LIVECHANNEL/LIVETV_LIVETVCHANNEL_ABP_NEWS/images/LOGO_HD/image.png",
    url: "https://abpnewstv.akamaized.net/hls/live/2037930/abpnews/master.m3u8",
    resolution: "1080p"
  },
  {
    id: "akdcalcutta",
    name: "AKD Calcutta News (1080p)",
    group: "News",
    logo: "https://i.imgur.com/gKj3a0M.png",
    url: "https://stream.ottlive.co.in/akdcalcuttanews/index.m3u8",
    resolution: "1080p"
  },
  {
    id: "akhonkolkata",
    name: "Akhon Kolkata (1080p)",
    group: "News",
    logo: "https://i.imgur.com/uRj0qWz.png",
    url: "https://stream.ottlive.co.in/akhonkolkata/index.m3u8",
    resolution: "1080p"
  },
  {
    id: "alankartv",
    name: "Alankar TV (576p)",
    group: "Movies",
    logo: "https://jiotvimages.cdn.jio.com/dare_images/images/Alankar_TV.png",
    url: "https://mumt01.tangotv.in/h4bF6Zk9ALANKARTV/index.m3u8",
    resolution: "576p"
  },
  {
    id: "alltimemovies",
    name: "All Time Movies (1080p)",
    group: "Movies",
    logo: "https://jiotvimages.cdn.jio.com/dare_images/images/All_Time_Movies.png",
    url: "https://thelegitpro.in/HDlive/alltimemovies/index.fmp4.m3u8",
    resolution: "1080p"
  },
  {
    id: "amarujala",
    name: "AmarUjala (1080p)",
    group: "News",
    logo: "https://jiotvimages.cdn.jio.com/dare_images/images/Amar_Ujala.png",
    url: "https://d1e2x9jup1t3w7.cloudfront.net/out/v1/4faee3b99db046ff9b8ceebfe7e41662/index.m3u8",
    resolution: "1080p"
  },
  {
    id: "amritatv",
    name: "Amrita TV (576p)",
    group: "Entertainment",
    logo: "https://xstreamcp-assets-msp.streamready.in/assets/LIVETV/LIVECHANNEL/LIVETV_LIVETVCHANNEL_AMRITA_TV/images/LOGO_HD/image.png",
    url: "https://mumt01.tangotv.in/bX0v7Ka2AMRITATV/index.m3u8",
    resolution: "576p"
  },
  {
    id: "amritgurbani",
    name: "Amrit Gurbani (1080p)",
    group: "Religious",
    logo: "https://jiotvimages.cdn.jio.com/dare_images/images/Amrit_Gurbani.png",
    url: "https://thelegitpro.in/HDlive/amritgurbani/index.fmp4.m3u8",
    resolution: "1080p"
  },
  {
    id: "anandtv",
    name: "Anand TV (720p)",
    group: "Religious",
    logo: "https://i.imgur.com/3rD9F8N.png",
    url: "https://cdn.pishow.tv/ott/live/1054/master.m3u8",
    resolution: "720p"
  },
  {
    id: "anandwaritv",
    name: "Anand Wari TV (1080p)",
    group: "Religious",
    logo: "https://jiotvimages.cdn.jio.com/dare_images/images/Anand_Wari_TV.png",
    url: "https://thelegitpro.in/HDlive/anandwaritv/index.fmp4.m3u8",
    resolution: "1080p"
  },
  {
    id: "anandpurlive",
    name: "Anandpur Live (720p)",
    group: "Religious",
    logo: "https://i.imgur.com/dK5zZ0T.png",
    url: "https://live.anandpurlive.com/live/stream.m3u8",
    resolution: "720p"
  },
  {
    id: "anandabarta",
    name: "Ananda Barta (1080p)",
    group: "News",
    logo: "https://i.imgur.com/tC7FqYV.png",
    url: "https://stream.ottlive.co.in/anandabarta/index.m3u8",
    resolution: "1080p"
  },
  {
    id: "anbnews",
    name: "ANB News (1080p)",
    group: "News",
    logo: "https://jiotvimages.cdn.jio.com/dare_images/images/ANB_News.png",
    url: "https://thelegitpro.in/HDlive/anbnews/index.fmp4.m3u8",
    resolution: "1080p"
  },
  {
    id: "andyharyana",
    name: "Andy Haryana (1080p)",
    group: "Culture",
    logo: "https://jiotvimages.cdn.jio.com/dare_images/images/Andy_Haryana.png",
    url: "https://thelegitpro.in/HDlive/andyharyana/index.fmp4.m3u8",
    resolution: "1080p"
  },
  {
    id: "angeltv",
    name: "Angel TV (720p)",
    group: "Religious",
    logo: "https://jiotvimages.cdn.jio.com/dare_images/images/Angel_TV.png",
    url: "https://angeltv.bozztv.com/angeltv/angeltv_live/index.m3u8",
    resolution: "720p"
  },
  {
    id: "animalplanet",
    name: "Animal Planet (576p)",
    group: "Documentary",
    logo: "https://xstreamcp-assets-msp.streamready.in/assets/LIVETV/LIVECHANNEL/LIVETV_LIVETVCHANNEL_ANIMAL_PLANET/images/LOGO_HD/image.png",
    url: "https://amg01281-warnerbros-animalplanet-samsungin-0k3sm.amagi.tv/playlist/amg01281-warnerbros-animalplanet-samsungin/playlist.m3u8",
    resolution: "576p"
  },
  {
    id: "animalplanethd",
    name: "Animal Planet HD (1080p)",
    group: "Documentary",
    logo: "https://xstreamcp-assets-msp.streamready.in/assets/LIVETV/LIVECHANNEL/LIVETV_LIVETVCHANNEL_ANIMAL_PLANET_HD_WORLD/images/LOGO_HD/image.png",
    url: "https://amg01281-warnerbros-animalplanet-samsungin-0k3sm.amagi.tv/playlist/amg01281-warnerbros-animalplanet-samsungin/playlist.m3u8",
    resolution: "1080p"
  },
  {
    id: "animaxasiaindia",
    name: "Animax Asia India (1080p)",
    group: "Entertainment",
    logo: "https://i.imgur.com/kPsmq28.png",
    url: "https://amg01281-koreancitypvtl-animax-samsungin-83f1e.amagi.tv/playlist/amg01281-koreancitypvtl-animax-samsungin/playlist.m3u8",
    resolution: "1080p"
  },
  {
    id: "anjantv",
    name: "Anjan TV (576p)",
    group: "Entertainment",
    logo: "https://jiotvimages.cdn.jio.com/dare_images/images/Anjan_TV.png",
    url: "https://mumt01.tangotv.in/xG4v5Za3ANJANTV/index.m3u8",
    resolution: "576p"
  },
  {
    id: "anmoltv",
    name: "Anmol TV (1080p)",
    group: "Entertainment",
    logo: "https://jiotvimages.cdn.jio.com/dare_images/images/Anmol_TV.png",
    url: "https://thelegitpro.in/HDlive/anmoltv/index.fmp4.m3u8",
    resolution: "1080p"
  },
  {
    id: "apn",
    name: "APN (1080p)",
    group: "News",
    logo: "https://jiotvimages.cdn.jio.com/dare_images/images/APN.png",
    url: "https://stream.ottlive.co.in/apn/index.m3u8",
    resolution: "1080p"
  },
  {
    id: "apnapunjabtv",
    name: "Apna Punjab TV (1080p)",
    group: "Entertainment",
    logo: "https://i.imgur.com/k6lP460.png",
    url: "https://thelegitpro.in/HDlive/apnapunjabtv/index.fmp4.m3u8",
    resolution: "1080p"
  },
  {
    id: "aradanatv",
    name: "Aradana TV (576p)",
    group: "Religious",
    logo: "https://jiotvimages.cdn.jio.com/dare_images/images/Aradana_TV.png",
    url: "https://mumt01.tangotv.in/qW7v3Zr9ARADANATV/index.m3u8",
    resolution: "576p"
  },
  {
    id: "argusnews",
    name: "Argus News (1080p)",
    group: "News",
    logo: "https://jiotvimages.cdn.jio.com/dare_images/images/Argus_News.png",
    url: "https://stream.ottlive.co.in/argusnews/index.m3u8",
    resolution: "1080p"
  },
  {
    id: "arputharyesu",
    name: "Arputhar Yesu TV (720p)",
    group: "Religious",
    logo: "https://i.imgur.com/YwNq92q.png",
    url: "https://cdn.pishow.tv/ott/live/1056/master.m3u8",
    resolution: "720p"
  },
  {
    id: "ashwaveeganews",
    name: "Ashwaveega News 24x7 (1080p)",
    group: "News",
    logo: "https://jiotvimages.cdn.jio.com/dare_images/images/Ashwaveega_News.png",
    url: "https://thelegitpro.in/HDlive/ashwaveeganews/index.fmp4.m3u8",
    resolution: "1080p"
  },
  {
    id: "asiannews",
    name: "Asian News (1080p)",
    group: "News",
    logo: "https://jiotvimages.cdn.jio.com/dare_images/images/Asian_News.png",
    url: "https://thelegitpro.in/HDlive/asiannews/index.fmp4.m3u8",
    resolution: "1080p"
  },
  {
    id: "asianethd",
    name: "Asianet HD (1080p)",
    group: "Entertainment",
    logo: "https://xstreamcp-assets-msp.streamready.in/assets/LIVETV/LIVECHANNEL/LIVETV_LIVETVCHANNEL_ASIANET_HD/images/LOGO_HD/image.png",
    url: "https://yuppparoriglin.akamaized.net/181224/smil:asianet.smil/playlist.m3u8?hdnts=st=1735898689~exp=1835898688~acl=*~hmac=f5fe24724fe05481e3841f9eb5ab8efdee0a3dd83645ae9dcf45703f525bab7b",
    resolution: "1080p"
  },
  {
    id: "asianetmovies",
    name: "Asianet Movies (576p)",
    group: "Movies",
    logo: "https://xstreamcp-assets-msp.streamready.in/assets/LIVETV/LIVECHANNEL/LIVETV_LIVETVCHANNEL_ASIANET_MOVIES/images/LOGO_HD/image.png",
    url: "https://yuppparoriglin.akamaized.net/181224/smil:asianetmovies.smil/playlist.m3u8?hdnts=st=1735898689~exp=1835898688~acl=*~hmac=f5fe24724fe05481e3841f9eb5ab8efdee0a3dd83645ae9dcf45703f525bab7b",
    resolution: "576p"
  },
  {
    id: "asianetnews",
    name: "Asianet News (576p)",
    group: "News",
    logo: "https://xstreamcp-assets-msp.streamready.in/assets/LIVETV/LIVECHANNEL/LIVETV_LIVETVCHANNEL_ASIANET_NEWS/images/LOGO_HD/image.png",
    url: "https://yuppparoriglin.akamaized.net/181224/smil:asianetnews.smil/playlist.m3u8?hdnts=st=1735898689~exp=1835898688~acl=*~hmac=f5fe24724fe05481e3841f9eb5ab8efdee0a3dd83645ae9dcf45703f525bab7b",
    resolution: "576p"
  },
  {
    id: "asianetsuvarna",
    name: "Asianet Suvarna News (576p)",
    group: "News",
    logo: "https://xstreamcp-assets-msp.streamready.in/assets/LIVETV/LIVECHANNEL/LIVETV_LIVETVCHANNEL_ASIANET_SUVARNA_NEWS/images/LOGO_HD/image.png",
    url: "https://yuppparoriglin.akamaized.net/181224/smil:suvarnanews.smil/playlist.m3u8?hdnts=st=1735898689~exp=1835898688~acl=*~hmac=f5fe24724fe05481e3841f9eb5ab8efdee0a3dd83645ae9dcf45703f525bab7b",
    resolution: "576p"
  },
  {
    id: "asomlive24",
    name: "Asom Live 24 (1080p)",
    group: "News",
    logo: "https://jiotvimages.cdn.jio.com/dare_images/images/Asom_Live_24.png",
    url: "https://thelegitpro.in/HDlive/asomlive24/index.fmp4.m3u8",
    resolution: "1080p"
  },
  {
    id: "assamtalks",
    name: "Assam Talks (1080p)",
    group: "News",
    logo: "https://jiotvimages.cdn.jio.com/dare_images/images/Assam_Talks.png",
    url: "https://stream.ottlive.co.in/assamtalks/index.m3u8",
    resolution: "1080p"
  },
  {
    id: "atnsamachar",
    name: "ATN Samachar (1080p)",
    group: "News",
    logo: "https://i.imgur.com/xT3x05Z.png",
    url: "https://stream.ottlive.co.in/atnsamachar/index.m3u8",
    resolution: "1080p"
  },
  {
    id: "awaazindiatv",
    name: "Awaaz India TV (1080p)",
    group: "News",
    logo: "https://jiotvimages.cdn.jio.com/dare_images/images/Awaaz_India_TV.png",
    url: "https://thelegitpro.in/HDlive/awaazindiatv/index.fmp4.m3u8",
    resolution: "1080p"
  },
  {
    id: "awakeningtv",
    name: "Awakening TV (1080p)",
    group: "Religious",
    logo: "https://jiotvimages.cdn.jio.com/dare_images/images/Awakening_TV.png",
    url: "https://stream.ottlive.co.in/awakeningtv/index.m3u8",
    resolution: "1080p"
  },
  {
    id: "ayushtv",
    name: "Ayush TV (1080p)",
    group: "Culture",
    logo: "https://xstreamcp-assets-msp.streamready.in/assets/LIVETV/LIVECHANNEL/LIVETV_LIVETVCHANNEL_AYUSH_TV/images/LOGO_HD/image.png",
    url: "https://mumt01.tangotv.in/tY8v9Ko1AYUSHTV/index.m3u8",
    resolution: "1080p"
  },
  {
    id: "b4ubhojpuri",
    name: "B4U Bhojpuri (576p)",
    group: "Movies",
    logo: "https://xstreamcp-assets-msp.streamready.in/assets/LIVETV/LIVECHANNEL/LIVETV_LIVETVCHANNEL_B4U_BHOJPURI/images/LOGO_HD/image.png",
    url: "https://amg01281-b4unetwork-b4ubhojpuri-samsungin-0xdfg.amagi.tv/playlist/amg01281-b4unetwork-b4ubhojpuri-samsungin/playlist.m3u8",
    resolution: "576p"
  },
  {
    id: "b4ubhojpuriplus",
    name: "B4U Bhojpuri Plus (1080p)",
    group: "Movies",
    logo: "https://jiotvimages.cdn.jio.com/dare_images/images/B4U_Bhojpuri_Plus.png",
    url: "https://thelegitpro.in/HDlive/b4ubhojpuriplus/index.fmp4.m3u8",
    resolution: "1080p"
  },
  {
    id: "b4ukadak",
    name: "B4U Kadak (576p)",
    group: "Movies",
    logo: "https://xstreamcp-assets-msp.streamready.in/assets/LIVETV/LIVECHANNEL/LIVETV_LIVETVCHANNEL_B4U_KADAK/images/LOGO_HD/image.png",
    url: "https://amg01281-b4unetwork-b4ukadak-samsungin-6x3ka.amagi.tv/playlist/amg01281-b4unetwork-b4ukadak-samsungin/playlist.m3u8",
    resolution: "576p"
  },
  {
    id: "b4umovies",
    name: "B4U Movies (576p)",
    group: "Movies",
    logo: "https://xstreamcp-assets-msp.streamready.in/assets/LIVETV/LIVECHANNEL/LIVETV_LIVETVCHANNEL_B4U_MOVIES/images/LOGO_HD/image.png",
    url: "https://amg01281-b4unetwork-b4umovies-samsungin-9xk7e.amagi.tv/playlist/amg01281-b4unetwork-b4umovies-samsungin/playlist.m3u8",
    resolution: "576p"
  },
  {
    id: "b4umusic",
    name: "B4U Music (576p)",
    group: "Music",
    logo: "https://xstreamcp-assets-msp.streamready.in/assets/LIVETV/LIVECHANNEL/LIVETV_LIVETVCHANNEL_B4U_MUSIC/images/LOGO_HD/image.png",
    url: "https://amg01281-b4unetwork-b4umusic-samsungin-7j2sk.amagi.tv/playlist/amg01281-b4unetwork-b4umusic-samsungin/playlist.m3u8",
    resolution: "576p"
  },
  {
    id: "badakhabar",
    name: "Bada Khabar (1080p)",
    group: "News",
    logo: "https://jiotvimages.cdn.jio.com/dare_images/images/Bada_Khabar.png",
    url: "https://thelegitpro.in/HDlive/badakhabar/index.fmp4.m3u8",
    resolution: "1080p"
  },
  {
    id: "balleballe",
    name: "Balle Balle (720p)",
    group: "Music",
    logo: "https://jiotvimages.cdn.jio.com/dare_images/images/Balle_Balle.png",
    url: "https://mumt01.tangotv.in/mY9v4Kq1BALLEBALLE/index.m3u8",
    resolution: "720p"
  }
];

// Parser helper for any M3U or M3U8 string
export function parseM3uPlaylist(content: string): TvChannel[] {
  const lines = content.split(/\r?\n/);
  const channels: TvChannel[] = [];
  let currentExtInf: { name: string; logo?: string; group?: string; id?: string } | null = null;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    if (line.startsWith('#EXTINF:')) {
      const tvgIdMatch = line.match(/tvg-id="([^"]*)"/i);
      const tvgLogoMatch = line.match(/tvg-logo="([^"]*)"/i);
      const groupMatch = line.match(/group-title="([^"]*)"/i);
      const commaIdx = line.lastIndexOf(',');
      const name = commaIdx !== -1 ? line.substring(commaIdx + 1).trim() : 'Live Channel';

      currentExtInf = {
        name: name || 'Channel ' + (channels.length + 1),
        id: tvgIdMatch ? tvgIdMatch[1] : undefined,
        logo: tvgLogoMatch ? tvgLogoMatch[1] : undefined,
        group: groupMatch ? groupMatch[1] : 'General'
      };
    } else if (!line.startsWith('#') && (line.startsWith('http://') || line.startsWith('https://'))) {
      const channelName = currentExtInf?.name || `Live Stream ${channels.length + 1}`;
      const channelId = currentExtInf?.id || `ch-custom-${channels.length + 1}-${Date.now()}`;
      
      channels.push({
        id: channelId,
        name: channelName,
        group: currentExtInf?.group || 'Custom',
        logo: currentExtInf?.logo || '',
        url: line,
        isCustom: true
      });
      currentExtInf = null;
    }
  }

  return channels;
}

// Xtream Codes API helper
export async function fetchXtreamChannels(serverUrl: string, user: string, pass: string): Promise<TvChannel[]> {
  const cleanServer = serverUrl.replace(/\/+$/, '');
  const apiUrl = `${cleanServer}/player_api.php?username=${encodeURIComponent(user)}&password=${encodeURIComponent(pass)}&action=get_live_streams`;

  const res = await fetch(apiUrl);
  if (!res.ok) {
    throw new Error(`Xtream Codes server returned status ${res.status}`);
  }
  const data = await res.json();
  if (!Array.isArray(data)) {
    throw new Error('Invalid response from Xtream Codes server. Check credentials.');
  }

  return data.map((stream: any, index: number) => {
    const streamId = stream.stream_id || index;
    const streamUrl = `${cleanServer}/live/${encodeURIComponent(user)}/${encodeURIComponent(pass)}/${streamId}.m3u8`;
    return {
      id: `xtream-${streamId}`,
      name: stream.name || `Live ${streamId}`,
      group: stream.category_name || 'Xtream Live',
      logo: stream.stream_icon || '',
      url: streamUrl,
      resolution: 'Adaptive',
      isCustom: true
    };
  });
}
