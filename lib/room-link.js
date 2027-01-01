// Lightweight peer-to-peer room link for 2 phones (same OR different Wi-Fi / 4G / 5G)
// Uses WebRTC DataChannel via PeerJS public signaling server (zero server setup required)
// Plus same-device BroadcastChannel fallback for quick 2-tab testing.

const PEER_PREFIX = 'huit-aims-go-v1-';

export class RoomLink {
  constructor({ role, onStatus, onMessage }) {
    this.role = role; // 'bia' (host) or 'dai' (client)
    this.onStatus = onStatus || (() => {});
    this.onMessage = onMessage || (() => {});
    this.roomCode = '';
    this.peer = null;
    this.conn = null;
    this.bc = null;
    this.connected = false;
  }

  _setStatus(state, text) {
    this.connected = state === 'connected';
    this.onStatus(state, text);
  }

  _openBroadcast(code) {
    try {
      if (this.bc) this.bc.close();
      this.bc = new BroadcastChannel(PEER_PREFIX + code);
      this.bc.onmessage = (ev) => {
        if (ev.data && ev.data.__from !== this.role) {
          this.onMessage(ev.data.payload);
        }
      };
    } catch (_) {}
  }

  _bindConn(conn) {
    if (this.conn && this.conn !== conn) {
      try { this.conn.close(); } catch (_) {}
    }
    this.conn = conn;
    conn.on('open', () => {
      this._setStatus('connected', `Đã kết nối phòng ${this.roomCode}`);
    });
    conn.on('data', (data) => {
      if (data && typeof data === 'object') this.onMessage(data);
    });
    conn.on('close', () => {
      this._setStatus('waiting', `Mất kết nối — chờ ghép lại phòng ${this.roomCode}`);
    });
    conn.on('error', () => {
      this._setStatus('error', 'Lỗi kết nối DataChannel');
    });
  }

  startHost(code) {
    this.roomCode = String(code).trim();
    this._openBroadcast(this.roomCode);
    this._setStatus('connecting', `Đang mở phòng ${this.roomCode}...`);

    if (typeof window.Peer !== 'function') {
      this._setStatus('waiting', `Chế độ nội bộ (chưa tải PeerJS) · Phòng ${this.roomCode}`);
      return;
    }

    try {
      if (this.peer) this.peer.destroy();
      this.peer = new window.Peer(PEER_PREFIX + this.roomCode, {
        debug: 0,
        config: {
          iceServers: [
            { urls: 'stun:stun.l.google.com:19302' },
            { urls: 'stun:stun1.l.google.com:19302' },
          ],
        },
      });
      this.peer.on('open', () => {
        this._setStatus('waiting', `Sẵn sàng · Chờ Đài chỉ huy nhập mã ${this.roomCode}`);
      });
      this.peer.on('connection', (conn) => this._bindConn(conn));
      this.peer.on('error', (err) => {
        if (err && err.type === 'unavailable-id') {
          this._setStatus('error', `Mã ${this.roomCode} đang bận — đổi mã khác`);
        } else {
          this._setStatus('error', `Không tạo được phòng (${err?.type || 'mạng'})`);
        }
      });
    } catch (e) {
      this._setStatus('error', 'Không khởi tạo được WebRTC');
    }
  }

  connectClient(code) {
    this.roomCode = String(code).trim();
    this._openBroadcast(this.roomCode);
    this._setStatus('connecting', `Đang nối tới phòng ${this.roomCode}...`);

    if (typeof window.Peer !== 'function') {
      this._setStatus('waiting', `Chế độ nội bộ (chưa tải PeerJS) · Phòng ${this.roomCode}`);
      return;
    }

    try {
      if (this.peer) this.peer.destroy();
      this.peer = new window.Peer({
        debug: 0,
        config: {
          iceServers: [
            { urls: 'stun:stun.l.google.com:19302' },
            { urls: 'stun:stun1.l.google.com:19302' },
          ],
        },
      });
      this.peer.on('open', () => {
        const conn = this.peer.connect(PEER_PREFIX + this.roomCode, { reliable: true });
        this._bindConn(conn);
      });
      this.peer.on('error', (err) => {
        this._setStatus('error', `Không tìm thấy phòng ${this.roomCode} (${err?.type || 'mạng'})`);
      });
    } catch (e) {
      this._setStatus('error', 'Không khởi tạo được WebRTC');
    }
  }

  send(payload) {
    let sent = false;
    if (this.conn && this.conn.open) {
      try { this.conn.send(payload); sent = true; } catch (_) {}
    }
    if (this.bc) {
      try { this.bc.postMessage({ __from: this.role, payload }); sent = true; } catch (_) {}
    }
    return sent;
  }

  close() {
    try { if (this.conn) this.conn.close(); } catch (_) {}
    try { if (this.peer) this.peer.destroy(); } catch (_) {}
    try { if (this.bc) this.bc.close(); } catch (_) {}
    this.conn = null;
    this.peer = null;
    this.bc = null;
    this.connected = false;
  }
}
