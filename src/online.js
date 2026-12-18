// Online features for the website: sign-in, Ranking and live Duel, on Firebase.
// The game talks to these through window.CMOnline, which mirrors the small
// db/room interface the game already uses.
import { initializeApp } from 'firebase/app';
import {
  getAuth, onAuthStateChanged, signInAnonymously, signInWithPopup, linkWithPopup,
  signInWithCredential, linkWithCredential, GoogleAuthProvider, OAuthProvider, signOut, connectAuthEmulator,
} from 'firebase/auth';
import {
  getDatabase, ref, get, set, update, remove, onValue, onDisconnect, query,
  orderByChild, limitToLast, connectDatabaseEmulator,
} from 'firebase/database';

const cfg = window.FIREBASE_CONFIG;
if (cfg && cfg.apiKey) start(cfg);

function start(cfg) {
  const app = initializeApp(cfg);
  const auth = getAuth(app);
  const rtdb = getDatabase(app);
  if (cfg.emulator) {
    connectAuthEmulator(auth, 'http://' + cfg.emulator.auth, { disableWarnings: true });
    const [h, p] = cfg.emulator.database.split(':');
    connectDatabaseEmulator(rtdb, h, +p);
  }

  const listeners = new Set();
  let user = null;
  let firstAuth;
  const authReady = new Promise(r => (firstAuth = r));
  onAuthStateChanged(auth, u => {
    user = u;
    if (!u) signInAnonymously(auth).catch(() => firstAuth());
    else firstAuth();
    listeners.forEach(f => f(info()));
  });

  const info = () => user ? {
    uid: user.uid,
    signedIn: !user.isAnonymous,
    name: user.displayName || '',
    via: (user.providerData[0] || {}).providerId || 'anonymous',
  } : null;

  const providers = {
    google: () => new GoogleAuthProvider(),
    apple: () => { const p = new OAuthProvider('apple.com'); p.addScope('name'); return p; },
  };

  // Sign in with Google or Apple. If the player was already playing as a guest,
  // keep their scores by linking the guest account to the new sign-in.
  async function signIn(kind) {
    const provider = providers[kind]();
    try {
      if (user && user.isAnonymous) await linkWithPopup(user, provider);
      else await signInWithPopup(auth, provider);
    } catch (e) {
      if (e.code === 'auth/credential-already-in-use') {
        const cred = kind === 'google'
          ? GoogleAuthProvider.credentialFromError(e)
          : OAuthProvider.credentialFromError(e);
        if (!cred) throw e;
        await signInWithCredential(auth, cred);
      } else throw e;
    }
    await auth.currentUser.reload();
    user = auth.currentUser;
    listeners.forEach(f => f(info()));
    return info();
  }

  // ---- db: the subset of the artifact db API the game uses ----
  const snapDocs = s => {
    const docs = [];
    s.forEach(c => { docs.push({ id: c.key, data: () => c.val() }); });
    return docs;
  };
  const db = {
    collection: name => ({
      orderBy: (field, dir) => ({
        limit: n => ({
          onSnapshot(cb, err) {
            const q = query(ref(rtdb, name), orderByChild(field), limitToLast(n));
            return onValue(q, s => {
              const docs = snapDocs(s).filter(d => d.data()[field] != null);
              if (dir === 'desc') docs.reverse();
              cb({ docs });
            }, err);
          },
        }),
      }),
    }),
    doc: path => ({
      get: () => get(ref(rtdb, path)).then(s => ({ exists: s.exists(), data: () => s.val() })),
      set: d => set(ref(rtdb, path), d),
      update: d => update(ref(rtdb, path), d),
    }),
  };

  // ---- room: live Duel presence, same shape as the artifact room API ----
  const room = {
    async join(name) {
      if (!user || user.isAnonymous) throw new Error('sign-in needed');
      const me = user.uid;
      const base = 'duels/' + name.replace(/[^a-z0-9-]/gi, '');
      const mine = ref(rtdb, base + '/' + me);
      let peers = [], state = {};
      const cbs = [];
      await onDisconnect(mine).remove();
      const stop = onValue(ref(rtdb, base), s => {
        const v = s.val() || {};
        peers = Object.keys(v).map(id => ({
          kind: 'viewer', sameTab: id === me, presence: parse(v[id]),
        }));
        cbs.forEach(([f]) => f(peers));
      }, () => cbs.forEach(([, lost]) => lost && lost()));
      return {
        async presence(patch) {
          state = { ...state, ...patch, at: Date.now() };
          await set(mine, { ...state, sc: JSON.stringify(state.sc || []) });
        },
        onPeers(f, lost) { cbs.push([f, lost]); f(peers); },
        peers: () => peers,
        async leave() { stop(); await onDisconnect(mine).cancel(); await remove(mine); },
      };
    },
  };
  const parse = p => ({ ...p, sc: safeJSON(p && p.sc) });
  const safeJSON = s => { try { return JSON.parse(s) || []; } catch (e) { return []; } };

  window.CMOnline = {
    ready: authReady.then(() => true),
    db, room,
    me: info,
    uid: () => user && user.uid,
    onAuth: f => { listeners.add(f); f(info()); },
    signIn,
    signOut: () => signOut(auth),
    apple: !!cfg.apple,
  };
  // Local testing only: sign in with a fake Google account on the Firebase emulator.
  if (cfg.emulator) window.CMOnline.testSignIn = async (sub, name) => {
    const cred = GoogleAuthProvider.credential(JSON.stringify({ sub, name, email: sub + '@example.com' }));
    try { await linkWithCredential(user, cred); } catch (e) { await signInWithCredential(auth, cred); }
    await auth.currentUser.reload(); user = auth.currentUser;
    listeners.forEach(f => f(info())); return info();
  };
  window.dispatchEvent(new Event('cm-online'));
}
