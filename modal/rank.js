/* 랭킹: Firebase(Firestore + 익명 로그인). 필요할 때만 불러와요. */
(function () {
  'use strict';
  if (window.OddRank) return; // 테스트용 대체 허용
  const CFG = {
    apiKey: "AIzaSyB8F_J3GXKMmBbI3nktvjGdkOtIuaOQQhc",
    authDomain: "odd-one-out-da5b2.firebaseapp.com",
    projectId: "odd-one-out-da5b2",
    storageBucket: "odd-one-out-da5b2.firebasestorage.app",
    messagingSenderId: "474212156927",
    appId: "1:474212156927:web:087be0abbb678a0f9d13ca"
  };
  const BASE = 'https://www.gstatic.com/firebasejs/10.14.1/';
  const COL = 'wdaily'; // 조동사 찾기 게임 오늘의 챌린지 랭킹
  let boot = null;

  function init() {
    if (boot) return boot;
    boot = (async () => {
      const [appM, authM, fsM] = await Promise.all([
        import(BASE + 'firebase-app.js'), import(BASE + 'firebase-auth.js'), import(BASE + 'firebase-firestore.js')]);
      const app = appM.initializeApp(CFG);
      const auth = authM.getAuth(app);
      const db = fsM.getFirestore(app);
      return { authM, fsM, auth, db };
    })().catch(e => { boot = null; throw e; });
    return boot;
  }
  async function user(S) {
    await S.auth.authStateReady();
    if (!S.auth.currentUser) await S.authM.signInAnonymously(S.auth);
    return S.auth.currentUser;
  }
  const col = (S, date) => S.fsM.collection(S.db, COL, date, 'scores');

  async function top(date, n) {
    const S = await init(), f = S.fsM;
    const snap = await f.getDocs(f.query(col(S, date), f.orderBy('score', 'desc'), f.limit(n || 20)));
    const rows = []; snap.forEach(d => rows.push(Object.assign({ uid: d.id }, d.data())));
    let total = rows.length;
    try { total = (await f.getCountFromServer(col(S, date))).data().count; } catch (e) {}
    let me = null; try { me = S.auth.currentUser ? S.auth.currentUser.uid : null; } catch (e) {}
    return { rows, total, me };
  }
  async function submit(date, name, score, stage, combo) {
    const S = await init(), f = S.fsM, u = await user(S);
    const ref = f.doc(S.db, COL, date, 'scores', u.uid);
    const old = await f.getDoc(ref);
    let saved = true;
    if (!old.exists() || score > old.data().score) {
      await f.setDoc(ref, { name, score, stage, combo, date, ts: f.serverTimestamp() });
    } else {
      saved = false; score = old.data().score; // 이미 더 높은 기록이 있어요
    }
    const higher = (await f.getCountFromServer(f.query(col(S, date), f.where('score', '>', score)))).data().count;
    const total = (await f.getCountFromServer(col(S, date))).data().count;
    return { saved, best: score, rank: higher + 1, total };
  }
  window.OddRank = { top, submit };
})();
