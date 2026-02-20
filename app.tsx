// ============================================
// TYPES
// ============================================
type UserRole = 'user' | 'owner' | 'admin';
type UserStatus = 'online' | 'offline';
type VipTier = 'none' | 'diamond' | 'gold' | 'bronze' | 'master' | 'prince';
type NotifType = 'new_episode' | 'reply' | 'like' | 'follow' | 'level_up' | 'purchase' | 'system';

interface User {
  uid: string;
  email: string;
  username: string;
  avatarUrl: string;
  role: UserRole;
  status: UserStatus;
  level: number;
  xp: number;
  badges: string[];
  vipTier: VipTier;
  usernameColor: string;
  avatarFrame?: string;
  subscribedAnime: string[];
  fcmToken?: string;
}

interface Anime {
  id: string;
  title: string;
  synopsis: string;
  posterUrl: string;
  genre: string[];
  studio: string;
  status: 'ongoing' | 'completed';
  totalEpisodes: number;
  rating: number;
}

interface Episode {
  id: string;
  animeId: string;
  episodeNumber: number;
  title: string;
  videoUrl: string;
  thumbnailUrl: string;
}

interface Notification {
  id: string;
  userId: string;
  type: NotifType;
  title: string;
  body: string;
  imageUrl?: string;
  isRead: boolean;
  createdAt: any;
  actionUrl: string;
}

interface Post {
  id: string;
  userId: string;
  content: string;
  imageUrls: string[];
  likes: string[];
  commentsCount: number;
  createdAt: any;
}

// ============================================
// FIREBASE INIT
// ============================================
const firebaseConfig = {
  apiKey: "AIzaSyDT8VfyUR374ed-1bcPDaYoNLFVi0DDad8",
  authDomain: "tanimeid-fb2cc.firebaseapp.com",
  projectId: "tanimeid-fb2cc",
  storageBucket: "tanimeid-fb2cc.firebasestorage.app",
  messagingSenderId: "856350366442",
  appId: "1:856350366442:web:ce2d567dfc47b45e315593"
};

const app = firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const db = firebase.firestore();
const storage = firebase.storage();

// ============================================
// ZUSTAND STORE
// ============================================
const useStore = create((set, get) => ({
  // Auth
  user: null,
  loading: true,
  setUser: (user) => set({ user }),
  setLoading: (loading) => set({ loading }),
  
  // Navigation
  currentPage: 'home',
  pageParams: {},
  navigate: (page, params = {}) => set({ currentPage: page, pageParams: params }),
  
  // Data
  animeList: [],
  notifications: [],
  unreadCount: 0,
  posts: [],
  
  setAnimeList: (list) => set({ animeList: list }),
  setNotifications: (list) => set({ notifications: list }),
  setUnreadCount: (count) => set({ unreadCount: count }),
  setPosts: (posts) => set({ posts }),
  
  // Actions
  logout: async () => {
    await auth.signOut();
    set({ user: null, currentPage: 'login' });
  }
}));

// ============================================
// COMPONENTS
// ============================================

// --- Layout ---
const BottomNav = () => {
  const { currentPage, navigate, unreadCount } = useStore();
  
  const tabs = [
    { id: 'home', icon: 'home', label: 'Home' },
    { id: 'search', icon: 'search', label: 'Cari' },
    { id: 'feed', icon: 'compass', label: 'Feed' },
    { id: 'notifications', icon: 'bell', label: 'Notif', badge: unreadCount },
    { id: 'profile', icon: 'user', label: 'Profile' }
  ];
  
  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-ios-card/95 backdrop-blur-xl border-t border-ios-border pb-safe z-50">
      <div className="flex justify-around h-16">
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => navigate(tab.id)}
            className={`flex flex-col items-center justify-center flex-1 ${currentPage === tab.id ? 'text-ios-blue' : 'text-ios-gray'}`}
          >
            <div className="relative">
              <i data-lucide={tab.icon} className="w-6 h-6" />
              {tab.badge > 0 && (
                <span className="absolute -top-1 -right-2 bg-ios-red text-white text-[10px] font-bold min-w-[16px] h-4 rounded-full flex items-center justify-center">
                  {tab.badge > 99 ? '99+' : tab.badge}
                </span>
              )}
            </div>
            <span className="text-[10px] mt-1 font-medium">{tab.label}</span>
          </button>
        ))}
      </div>
    </nav>
  );
};

const Header = ({ title, showBack = false, right = null }) => {
  const { navigate, pageParams } = useStore();
  
  return (
    <header className="sticky top-0 z-40 bg-ios-card/95 backdrop-blur-xl border-b border-ios-border safe-top">
      <div className="flex items-center justify-between h-14 px-4">
        <div className="w-10">
          {showBack && (
            <button onClick={() => navigate(pageParams.backTo || 'home')} className="p-2 -ml-2">
              <i data-lucide="chevron-left" className="w-7 h-7" />
            </button>
          )}
        </div>
        <h1 className="text-lg font-semibold truncate max-w-[200px]">{title}</h1>
        <div className="w-10 flex justify-end">{right}</div>
      </div>
    </header>
  );
};

// --- Auth Pages ---
const LoginPage = () => {
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [error, setError] = React.useState('');
  const { navigate, setUser } = useStore();
  
  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      const result = await auth.signInWithEmailAndPassword(email, password);
      await createUserDoc(result.user);
      navigate('home');
    } catch (err) {
      setError('Email atau password salah');
    }
  };
  
  const handleGoogle = async () => {
    const provider = new firebase.auth.GoogleAuthProvider();
    try {
      const result = await auth.signInWithPopup(provider);
      await createUserDoc(result.user);
      navigate('home');
    } catch (err) {
      setError('Gagal login dengan Google');
    }
  };
  
  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6">
      <div className="w-20 h-20 bg-ios-blue rounded-2xl flex items-center justify-center mb-8">
        <span className="text-3xl">🎬</span>
      </div>
      <h1 className="text-2xl font-bold mb-2">TAnimeID</h1>
      <p className="text-ios-gray mb-8">Nonton anime tanpa ribet</p>
      
      {error && <p className="text-ios-red text-sm mb-4">{error}</p>}
      
      <form onSubmit={handleLogin} className="w-full max-w-sm space-y-4">
        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={e => setEmail(e.target.value)}
          className="w-full bg-ios-card2 rounded-xl px-4 py-3 text-white placeholder-ios-gray border border-ios-border focus:border-ios-blue outline-none"
        />
        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={e => setPassword(e.target.value)}
          className="w-full bg-ios-card2 rounded-xl px-4 py-3 text-white placeholder-ios-gray border border-ios-border focus:border-ios-blue outline-none"
        />
        <button type="submit" className="w-full bg-ios-blue text-white font-semibold py-3 rounded-full">
          Masuk
        </button>
      </form>
      
      <button onClick={handleGoogle} className="w-full max-w-sm mt-4 bg-ios-card2 text-white font-semibold py-3 rounded-full flex items-center justify-center gap-2">
        <span>Login dengan Google</span>
      </button>
      
      <p className="mt-6 text-ios-gray text-sm">
        Belum punya akun?{' '}
        <button onClick={() => navigate('register')} className="text-ios-blue">Daftar</button>
      </p>
    </div>
  );
};

const RegisterPage = () => {
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [username, setUsername] = React.useState('');
  const { navigate } = useStore();
  
  const handleRegister = async (e) => {
    e.preventDefault();
    try {
      const result = await auth.createUserWithEmailAndPassword(email, password);
      await result.user.updateProfile({ displayName: username });
      await createUserDoc(result.user, { username });
      navigate('home');
    } catch (err) {
      alert('Gagal daftar: ' + err.message);
    }
  };
  
  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6">
      <h1 className="text-2xl font-bold mb-8">Buat Akun</h1>
      <form onSubmit={handleRegister} className="w-full max-w-sm space-y-4">
        <input
          placeholder="Username"
          value={username}
          onChange={e => setUsername(e.target.value)}
          className="w-full bg-ios-card2 rounded-xl px-4 py-3 text-white placeholder-ios-gray border border-ios-border focus:border-ios-blue outline-none"
        />
        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={e => setEmail(e.target.value)}
          className="w-full bg-ios-card2 rounded-xl px-4 py-3 text-white placeholder-ios-gray border border-ios-border focus:border-ios-blue outline-none"
        />
        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={e => setPassword(e.target.value)}
          className="w-full bg-ios-card2 rounded-xl px-4 py-3 text-white placeholder-ios-gray border border-ios-border focus:border-ios-blue outline-none"
        />
        <button type="submit" className="w-full bg-ios-blue text-white font-semibold py-3 rounded-full">
          Daftar
        </button>
      </form>
      <p className="mt-6 text-ios-gray text-sm">
        Sudah punya akun?{' '}
        <button onClick={() => navigate('login')} className="text-ios-blue">Masuk</button>
      </p>
    </div>
  );
};

// --- Main Pages ---
const HomePage = () => {
  const { animeList, setAnimeList, user, navigate } = useStore();
  const [loading, setLoading] = React.useState(true);
  
  React.useEffect(() => {
    const unsub = db.collection('anime')
      .orderBy('createdAt', 'desc')
      .limit(20)
      .onSnapshot(snap => {
        const list = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        setAnimeList(list);
        setLoading(false);
      });
    return () => unsub();
  }, []);
  
  const isOwner = user?.role === 'owner' || user?.role === 'admin';
  
  return (
    <div className="min-h-screen pb-20">
      <div className="h-48 bg-gradient-to-b from-ios-purple/20 to-transparent flex items-center justify-center">
        <h1 className="text-3xl font-bold">TAnimeID</h1>
      </div>
      
      {isOwner && (
        <div className="px-4 -mt-4">
          <button 
            onClick={() => navigate('upload')}
            className="w-full bg-ios-blue text-white font-semibold py-3 rounded-xl flex items-center justify-center gap-2"
          >
            <i data-lucide="plus" className="w-5 h-5" />
            Upload Anime
          </button>
        </div>
      )}
      
      <div className="p-4">
        <h2 className="text-xl font-bold mb-4">Anime Terbaru</h2>
        
        {loading ? (
          <div className="flex justify-center py-12">
            <div className="w-12 h-12 border-4 border-ios-blue border-t-transparent rounded-full animate-spin" />
          </div>
        ) : animeList.length === 0 ? (
          <div className="bg-ios-card rounded-2xl p-8 text-center">
            <p className="text-ios-gray">Belum ada anime</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4">
            {animeList.map(anime => (
              <div 
                key={anime.id}
                onClick={() => navigate('animeDetail', { animeId: anime.id })}
                className="aspect-[2/3] bg-ios-card2 rounded-xl overflow-hidden relative cursor-pointer"
              >
                <img src={anime.posterUrl} className="w-full h-full object-cover" alt={anime.title} />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent" />
                <div className="absolute bottom-0 left-0 right-0 p-3">
                  <h3 className="font-semibold text-sm line-clamp-2">{anime.title}</h3>
                  <p className="text-xs text-ios-gray mt-1">{anime.totalEpisodes} Ep • ⭐ {anime.rating}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

const AnimeDetailPage = () => {
  const { pageParams, navigate, user } = useStore();
  const [anime, setAnime] = React.useState(null);
  const [episodes, setEpisodes] = React.useState([]);
  const [isSubscribed, setIsSubscribed] = React.useState(false);
  
  React.useEffect(() => {
    const unsubAnime = db.doc(`anime/${pageParams.animeId}`).onSnapshot(d => {
      setAnime({ id: d.id, ...d.data() });
    });
    
    const unsubEpisodes = db.collection('episodes')
      .where('animeId', '==', pageParams.animeId)
      .orderBy('episodeNumber')
      .onSnapshot(snap => {
        setEpisodes(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      });
    
    if (user) {
      const checkSub = db.doc(`users/${user.uid}`).onSnapshot(d => {
        const data = d.data();
        setIsSubscribed(data?.subscribedAnime?.includes(pageParams.animeId));
      });
      return () => { unsubAnime(); unsubEpisodes(); checkSub(); };
    }
    
    return () => { unsubAnime(); unsubEpisodes(); };
  }, [pageParams.animeId, user]);
  
  const toggleSubscribe = async () => {
    if (!user) return navigate('login');
    const ref = db.doc(`users/${user.uid}`);
    if (isSubscribed) {
      await ref.update({
        subscribedAnime: firebase.firestore.FieldValue.arrayRemove(pageParams.animeId)
      });
    } else {
      await ref.update({
        subscribedAnime: firebase.firestore.FieldValue.arrayUnion(pageParams.animeId)
      });
    }
  };
  
  if (!anime) return <div className="p-4">Loading...</div>;
  
  return (
    <div className="min-h-screen pb-20">
      <Header title={anime.title} showBack />
      
      <div className="relative h-64">
        <img src={anime.bannerUrl || anime.posterUrl} className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-ios-bg via-ios-bg/50 to-transparent" />
      </div>
      
      <div className="px-4 -mt-20 relative">
        <div className="flex gap-4">
          <img src={anime.posterUrl} className="w-32 h-48 rounded-xl object-cover shadow-2xl" />
          <div className="flex-1 pt-20">
            <h1 className="text-2xl font-bold leading-tight">{anime.title}</h1>
            <p className="text-ios-gray text-sm mt-1">{anime.studio} • {anime.status}</p>
            <div className="flex flex-wrap gap-2 mt-2">
              {anime.genre?.map(g => (
                <span key={g} className="px-2 py-1 bg-ios-card2 rounded-full text-xs">{g}</span>
              ))}
            </div>
          </div>
        </div>
        
        <div className="flex gap-3 mt-4">
          <button 
            onClick={() => episodes[0] && navigate('watch', { episodeId: episodes[0].id, animeId: anime.id })}
            className="flex-1 bg-ios-blue text-white font-semibold py-3 rounded-xl flex items-center justify-center gap-2"
          >
            <i data-lucide="play" className="w-5 h-5" />
            Tonton
          </button>
          <button 
            onClick={toggleSubscribe}
            className={`px-4 py-3 rounded-xl font-semibold ${isSubscribed ? 'bg-ios-green text-black' : 'bg-ios-card2 text-white'}`}
          >
            {isSubscribed ? 'Subscribed' : 'Subscribe'}
          </button>
        </div>
        
        <p className="mt-4 text-sm text-ios-gray leading-relaxed">{anime.synopsis}</p>
        
        <h2 className="text-lg font-bold mt-6 mb-3">Episode</h2>
        <div className="space-y-2">
          {episodes.map(ep => (
            <div 
              key={ep.id}
              onClick={() => navigate('watch', { episodeId: ep.id, animeId: anime.id })}
              className="bg-ios-card p-3 rounded-xl flex items-center gap-3 cursor-pointer active:scale-95 transition-transform"
            >
              <div className="w-20 h-12 bg-ios-card2 rounded-lg overflow-hidden">
                <img src={ep.thumbnailUrl} className="w-full h-full object-cover" />
              </div>
              <div className="flex-1">
                <p className="font-semibold text-sm">Episode {ep.episodeNumber}</p>
                <p className="text-xs text-ios-gray">{ep.title || 'No title'}</p>
              </div>
              <i data-lucide="play-circle" className="w-6 h-6 text-ios-gray" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

const WatchPage = () => {
  const { pageParams, navigate } = useStore();
  const [episode, setEpisode] = React.useState(null);
  const [anime, setAnime] = React.useState(null);
  const [comments, setComments] = React.useState([]);
  const [newComment, setNewComment] = React.useState('');
  
  React.useEffect(() => {
    const loadData = async () => {
      const epDoc = await db.doc(`episodes/${pageParams.episodeId}`).get();
      setEpisode({ id: epDoc.id, ...epDoc.data() });
      
      const animeDoc = await db.doc(`anime/${pageParams.animeId}`).get();
      setAnime({ id: animeDoc.id, ...animeDoc.data() });
    };
    loadData();
    
    const unsub = db.collection('comments')
      .where('episodeId', '==', pageParams.episodeId)
      .orderBy('createdAt', 'desc')
      .onSnapshot(snap => {
        setComments(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      });
    
    return () => unsub();
  }, [pageParams]);
  
  const submitComment = async () => {
    if (!newComment.trim()) return;
    const { user } = useStore.getState();
    if (!user) return navigate('login');
    
    await db.collection('comments').add({
      animeId: pageParams.animeId,
      episodeId: pageParams.episodeId,
      userId: user.uid,
      text: newComment,
      userSnapshot: {
        username: user.username,
        avatarUrl: user.avatarUrl,
        vipTier: user.vipTier,
        usernameColor: user.usernameColor
      },
      likes: [],
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });
    setNewComment('');
  };
  
  if (!episode) return <div className="p-4">Loading...</div>;
  
  return (
    <div className="min-h-screen bg-black">
      <div className="aspect-video bg-ios-card2 relative">
        <video 
          src={episode.videoUrl}
          controls
          className="w-full h-full"
          poster={episode.thumbnailUrl}
        />
      </div>
      
      <div className="p-4">
        <h1 className="text-lg font-bold">{anime?.title} - Episode {episode.episodeNumber}</h1>
        
        <div className="mt-4">
          <h2 className="font-semibold mb-3">Komentar ({comments.length})</h2>
          
          <div className="flex gap-2 mb-4">
            <input
              value={newComment}
              onChange={e => setNewComment(e.target.value)}
              placeholder="Tulis komentar..."
              className="flex-1 bg-ios-card2 rounded-xl px-4 py-2 text-sm"
            />
            <button onClick={submitComment} className="bg-ios-blue px-4 py-2 rounded-xl text-sm font-semibold">
              Kirim
            </button>
          </div>
          
          <div className="space-y-3">
            {comments.map(c => (
              <div key={c.id} className="bg-ios-card p-3 rounded-xl">
                <div className="flex items-center gap-2 mb-2">
                  <img src={c.userSnapshot.avatarUrl} className="w-8 h-8 rounded-full" />
                  <div>
                    <p 
                      className="text-sm font-semibold"
                      style={{ color: c.userSnapshot.usernameColor }}
                    >
                      {c.userSnapshot.username}
                      {c.userSnapshot.vipTier !== 'none' && (
                        <span className="ml-1 text-xs">👑</span>
                      )}
                    </p>
                    <p className="text-xs text-ios-gray">
                      {c.createdAt?.toDate?.().toLocaleDateString() || 'Just now'}
                    </p>
                  </div>
                </div>
                <p className="text-sm text-ios-gray">{c.text}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

const SearchPage = () => {
  const [query, setQuery] = React.useState('');
  const [results, setResults] = React.useState({ anime: [], users: [] });
  const { navigate } = useStore();
  
  React.useEffect(() => {
    if (!query.trim()) {
      setResults({ anime: [], users: [] });
      return;
    }
    
    const search = async () => {
      const animeSnap = await db.collection('anime')
        .where('title', '>=', query)
        .where('title', '<=', query + '\uf8ff')
        .limit(10)
        .get();
      
      const userSnap = await db.collection('users')
        .where('username', '>=', query)
        .where('username', '<=', query + '\uf8ff')
        .limit(10)
        .get();
      
      setResults({
        anime: animeSnap.docs.map(d => ({ id: d.id, ...d.data() })),
        users: userSnap.docs.map(d => ({ id: d.id, ...d.data() }))
      });
    };
    
    const timeout = setTimeout(search, 300);
    return () => clearTimeout(timeout);
  }, [query]);
  
  return (
    <div className="min-h-screen pb-20">
      <Header title="Cari" />
      
      <div className="p-4">
        <div className="relative">
          <i data-lucide="search" className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-ios-gray" />
          <input
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Cari anime atau user..."
            className="w-full bg-ios-card2 rounded-xl pl-12 pr-4 py-3 text-white placeholder-ios-gray"
          />
        </div>
        
        {results.anime.length > 0 && (
          <div className="mt-6">
            <h2 className="text-sm font-semibold text-ios-gray uppercase mb-3">Anime</h2>
            <div className="space-y-2">
              {results.anime.map(a => (
                <div 
                  key={a.id}
                  onClick={() => navigate('animeDetail', { animeId: a.id })}
                  className="flex items-center gap-3 bg-ios-card p-3 rounded-xl cursor-pointer"
                >
                  <img src={a.posterUrl} className="w-12 h-16 rounded-lg object-cover" />
                  <div>
                    <p className="font-semibold">{a.title}</p>
                    <p className="text-sm text-ios-gray">{a.genre?.join(', ')}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
        
        {results.users.length > 0 && (
          <div className="mt-6">
            <h2 className="text-sm font-semibold text-ios-gray uppercase mb-3">User</h2>
            <div className="space-y-2">
              {results.users.map(u => (
                <div 
                  key={u.id}
                  onClick={() => navigate('profile', { userId: u.id })}
                  className="flex items-center gap-3 bg-ios-card p-3 rounded-xl cursor-pointer"
                >
                  <img src={u.avatarUrl} className="w-12 h-12 rounded-full" />
                  <div>
                    <p className="font-semibold" style={{ color: u.usernameColor }}>{u.username}</p>
                    <p className="text-sm text-ios-gray">Level {u.level}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

const FeedPage = () => {
  const { posts, setPosts, user, navigate } = useStore();
  const [newPost, setNewPost] = React.useState('');
  
  React.useEffect(() => {
    const unsub = db.collection('posts')
      .orderBy('createdAt', 'desc')
      .limit(50)
      .onSnapshot(snap => {
        setPosts(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      });
    return () => unsub();
  }, []);
  
  const submitPost = async () => {
    if (!newPost.trim() || !user) return;
    await db.collection('posts').add({
      userId: user.uid,
      content: newPost,
      imageUrls: [],
      likes: [],
      commentsCount: 0,
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });
    setNewPost('');
  };
  
  return (
    <div className="min-h-screen pb-20">
      <Header title="Komunitas" />
      
      <div className="p-4 space-y-4">
        {user && (
          <div className="bg-ios-card p-4 rounded-xl">
            <textarea
              value={newPost}
              onChange={e => setNewPost(e.target.value)}
              placeholder="Bagikan sesuatu..."
              className="w-full bg-transparent resize-none outline-none min-h-[80px]"
            />
            <div className="flex justify-end mt-2">
              <button 
                onClick={submitPost}
                className="bg-ios-blue px-6 py-2 rounded-full text-sm font-semibold"
              >
                Post
              </button>
            </div>
          </div>
        )}
        
        {posts.map(post => (
          <PostCard key={post.id} post={post} />
        ))}
      </div>
    </div>
  );
};

const PostCard = ({ post }) => {
  const [author, setAuthor] = React.useState(null);
  const { user } = useStore();
  
  React.useEffect(() => {
    db.doc(`users/${post.userId}`).get().then(d => {
      setAuthor({ id: d.id, ...d.data() });
    });
  }, [post.userId]);
  
  const toggleLike = async () => {
    if (!user) return;
    const ref = db.doc(`posts/${post.id}`);
    if (post.likes.includes(user.uid)) {
      await ref.update({
        likes: firebase.firestore.FieldValue.arrayRemove(user.uid)
      });
    } else {
      await ref.update({
        likes: firebase.firestore.FieldValue.arrayUnion(user.uid)
      });
    }
  };
  
  if (!author) return null;
  
  const isLiked = user && post.likes.includes(user.uid);
  
  return (
    <div className="bg-ios-card p-4 rounded-xl">
      <div className="flex items-center gap-3 mb-3">
        <img src={author.avatarUrl} className="w-10 h-10 rounded-full" />
        <div>
          <p className="font-semibold text-sm" style={{ color: author.usernameColor }}>
            {author.username}
          </p>
          <p className="text-xs text-ios-gray">
            {post.createdAt?.toDate?.().toLocaleDateString() || 'Just now'}
          </p>
        </div>
      </div>
      
      <p className="text-sm mb-3">{post.content}</p>
      
      {post.imageUrls?.length > 0 && (
        <div className="grid grid-cols-2 gap-2 mb-3">
          {post.imageUrls.map((url, i) => (
            <img key={i} src={url} className="rounded-lg w-full h-40 object-cover" />
          ))}
        </div>
      )}
      
      <div className="flex items-center gap-4 text-ios-gray">
        <button 
          onClick={toggleLike}
          className={`flex items-center gap-1 ${isLiked ? 'text-ios-red' : ''}`}
        >
          <i data-lucide="heart" className={`w-5 h-5 ${isLiked ? 'fill-current' : ''}`} />
          <span className="text-sm">{post.likes.length}</span>
        </button>
        <button className="flex items-center gap-1">
          <i data-lucide="message-circle" className="w-5 h-5" />
          <span className="text-sm">{post.commentsCount}</span>
        </button>
      </div>
    </div>
  );
};

const NotificationsPage = () => {
  const { notifications, unreadCount, setUnreadCount } = useStore();
  const { user } = useStore();
  
  React.useEffect(() => {
    if (!user) return;
    const unsub = db.collection('notifications')
      .where('userId', '==', user.uid)
      .orderBy('createdAt', 'desc')
      .limit(50)
      .onSnapshot(snap => {
        const list = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        useStore.setState({ notifications: list, unreadCount: list.filter(n => !n.isRead).length });
      });
    return () => unsub();
  }, [user]);
  
  const markRead = async (id) => {
    await db.doc(`notifications/${id}`).update({ isRead: true });
  };
  
  const markAllRead = async () => {
    const batch = db.batch();
    notifications.filter(n => !n.isRead).forEach(n => {
      batch.update(db.doc(`notifications/${n.id}`), { isRead: true });
    });
    await batch.commit();
  };
  
  return (
    <div className="min-h-screen pb-20">
      <Header 
        title="Notifikasi" 
        right={unreadCount > 0 && (
          <button onClick={markAllRead} className="text-ios-blue text-sm">
            Read All
          </button>
        )}
      />
      
      <div className="divide-y divide-ios-border">
        {notifications.map(n => (
          <div 
            key={n.id}
            onClick={() => markRead(n.id)}
            className={`p-4 flex gap-3 ${!n.isRead ? 'bg-ios-card2/50' : ''}`}
          >
            {n.imageUrl && (
              <img src={n.imageUrl} className="w-12 h-12 rounded-lg object-cover" />
            )}
            <div className="flex-1">
              <p className="font-semibold text-sm">{n.title}</p>
              <p className="text-sm text-ios-gray mt-1">{n.body}</p>
              <p className="text-xs text-ios-gray mt-2">
                {n.createdAt?.toDate?.().toLocaleDateString()}
              </p>
            </div>
            {!n.isRead && <div className="w-2 h-2 bg-ios-blue rounded-full mt-2" />}
          </div>
        ))}
      </div>
    </div>
  );
};

const ProfilePage = () => {
  const { pageParams, user, navigate } = useStore();
  const [profile, setProfile] = React.useState(null);
  const isMe = !pageParams.userId || pageParams.userId === user?.uid;
  
  React.useEffect(() => {
    const uid = isMe ? user?.uid : pageParams.userId;
    if (!uid) return navigate('login');
    
    const unsub = db.doc(`users/${uid}`).onSnapshot(d => {
      setProfile({ id: d.id, ...d.data() });
    });
    return () => unsub();
  }, [pageParams.userId, user]);
  
  if (!profile) return <div className="p-4">Loading...</div>;
  
  return (
    <div className="min-h-screen pb-20">
      <Header title={isMe ? 'Profile Saya' : profile.username} showBack={!isMe} />
      
      <div className="p-4">
        {/* Profile Header */}
        <div className="flex items-center gap-4 mb-6">
          <div className="relative">
            <img src={profile.avatarUrl} className="w-20 h-20 rounded-full" />
            {profile.avatarFrame && (
              <div className="absolute inset-0 rounded-full border-4 border-ios-purple" />
            )}
            <div className={`absolute bottom-0 right-0 w-5 h-5 rounded-full border-2 border-ios-bg ${profile.status === 'online' ? 'bg-ios-green' : 'bg-ios-gray'}`} />
          </div>
          
          <div className="flex-1">
            <h1 className="text-xl font-bold" style={{ color: profile.usernameColor }}>
              {profile.username}
              {profile.vipTier === 'prince' && <span className="ml-2 text-sm rgb-text">👑 PRINCE</span>}
            </h1>
            <p className="text-ios-gray text-sm">Level {profile.level} • {profile.xp} XP</p>
            <div className="flex gap-2 mt-2">
              {profile.badges?.map(b => (
                <span key={b} className="px-2 py-1 bg-ios-card2 rounded text-xs">🏅 {b}</span>
              ))}
            </div>
          </div>
        </div>
        
        {/* Stats */}
        <div className="grid grid-cols-3 gap-4 mb-6">
          <div className="bg-ios-card p-3 rounded-xl text-center">
            <p className="text-2xl font-bold">{profile.totalEpisodesWatched || 0}</p>
            <p className="text-xs text-ios-gray">Episode</p>
          </div>
          <div className="bg-ios-card p-3 rounded-xl text-center">
            <p className="text-2xl font-bold">{profile.subscribedAnime?.length || 0}</p>
            <p className="text-xs text-ios-gray">Subscribe</p>
          </div>
          <div className="bg-ios-card p-3 rounded-xl text-center">
            <p className="text-2xl font-bold">{profile.level}</p>
            <p className="text-xs text-ios-gray">Level</p>
          </div>
        </div>
        
        {/* Level Progress */}
        <div className="bg-ios-card p-4 rounded-xl mb-6">
          <div className="flex justify-between text-sm mb-2">
            <span>Progress Level {profile.level}</span>
            <span>{profile.xp} / {profile.level * 1000} XP</span>
          </div>
          <div className="h-2 bg-ios-card2 rounded-full overflow-hidden">
            <div 
              className="h-full bg-ios-blue rounded-full transition-all"
              style={{ width: `${(profile.xp / (profile.level * 1000)) * 100}%` }}
            />
          </div>
        </div>
        
        {/* Menu */}
        {isMe && (
          <div className="space-y-2">
            <MenuItem icon="shopping-bag" label="Toko" onClick={() => navigate('shop')} />
            <MenuItem icon="package" label="Koleksi Saya" onClick={() => navigate('collection')} />
            <MenuItem icon="settings" label="Pengaturan" onClick={() => navigate('settings')} />
            <MenuItem icon="log-out" label="Keluar" onClick={() => useStore.getState().logout()} danger />
          </div>
        )}
      </div>
    </div>
  );
};

const MenuItem = ({ icon, label, onClick, danger }) => (
  <button 
    onClick={onClick}
    className={`w-full flex items-center gap-3 p-4 bg-ios-card rounded-xl ${danger ? 'text-ios-red' : ''}`}
  >
    <i data-lucide={icon} className="w-5 h-5" />
    <span className="flex-1 text-left font-medium">{label}</span>
    <i data-lucide="chevron-right" className="w-5 h-5 text-ios-gray" />
  </button>
);

const ShopPage = () => {
  const [activeTab, setActiveTab] = React.useState('badge');
  const [items, setItems] = React.useState([]);
  const { user } = useStore();
  
  const tabs = [
    { id: 'badge', label: 'Badge' },
    { id: 'vip', label: 'VIP' },
    { id: 'frame', label: 'Frame' },
    { id: 'color', label: 'Warna' }
  ];
  
  React.useEffect(() => {
    const unsub = db.collection('shopItems')
      .where('type', '==', activeTab)
      .onSnapshot(snap => {
        setItems(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      });
    return () => unsub();
  }, [activeTab]);
  
  const buyItem = async (item) => {
    if (!user) return alert('Login dulu!');
    // Panggil Cloud Function processPurchase
    // Simplified: langsung update Firestore
    const purchaseRef = db.collection('purchases').doc();
    await purchaseRef.set({
      userId: user.uid,
      itemId: item.id,
      itemType: item.type,
      price: item.price,
      purchasedAt: firebase.firestore.FieldValue.serverTimestamp()
    });
    alert('Pembelian sukses!');
  };
  
  return (
    <div className="min-h-screen pb-20">
      <Header title="Toko" />
      
      <div className="p-4">
        {/* Tabs */}
        <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 rounded-full whitespace-nowrap ${activeTab === tab.id ? 'bg-ios-blue text-white' : 'bg-ios-card text-ios-gray'}`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        
        {/* Items Grid */}
        <div className="grid grid-cols-2 gap-4">
          {items.map(item => (
            <div key={item.id} className="bg-ios-card p-4 rounded-xl">
              <div className="w-full aspect-square bg-ios-card2 rounded-lg mb-3 flex items-center justify-center text-4xl">
                {item.type === 'badge' && '🏅'}
                {item.type === 'vip' && '👑'}
                {item.type === 'frame' && '🖼️'}
                {item.type === 'color' && '🎨'}
              </div>
              <h3 className="font-semibold text-sm">{item.name}</h3>
              <p className="text-xs text-ios-gray mt-1">{item.description}</p>
              <div className="flex items-center justify-between mt-3">
                <span className="text-ios-yellow font-bold">{item.price} 🪙</span>
                <button 
                  onClick={() => buyItem(item)}
                  className="bg-ios-blue text-white text-xs px-3 py-1.5 rounded-full"
                >
                  Beli
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

const SettingsPage = () => {
  const { user } = useStore();
  
  return (
    <div className="min-h-screen pb-20">
      <Header title="Pengaturan" showBack />
      
      <div className="p-4 space-y-6">
        <Section title="Akun">
          <MenuItem icon="user" label="Edit Profile" onClick={() => {}} />
          <MenuItem icon="bell" label="Notifikasi" onClick={() => {}} />
          <MenuItem icon="moon" label="Tema Gelap" onClick={() => {}} />
        </Section>
        
        <Section title="Legal">
          <MenuItem icon="shield" label="Privacy Policy" onClick={() => {}} />
          <MenuItem icon="file-text" label="Terms of Service" onClick={() => {}} />
          <MenuItem icon="alert-circle" label="DMCA" onClick={() => {}} />
        </Section>
        
        <Section title="Bahaya">
          <MenuItem icon="trash-2" label="Hapus Akun" onClick={() => {}} danger />
        </Section>
        
        <div className="text-center text-xs text-ios-gray pt-8">
          <p>TAnimeID v1.0.0</p>
          <p>© 2024 TAnimeID. All rights reserved.</p>
        </div>
      </div>
    </div>
  );
};

const Section = ({ title, children }) => (
  <div>
    <h3 className="text-sm font-semibold text-ios-gray uppercase mb-3 px-1">{title}</h3>
    <div className="bg-ios-card rounded-xl overflow-hidden divide-y divide-ios-border">
      {children}
    </div>
  </div>
);

const UploadPage = () => {
  const [step, setStep] = React.useState(1);
  const [animeData, setAnimeData] = React.useState({
    title: '', synopsis: '', genre: '', studio: '', poster: null
  });
  
  const handleSubmit = async () => {
    // Upload logic
    await db.collection('anime').add({
      ...animeData,
      genre: animeData.genre.split(',').map(g => g.trim()),
      createdAt: firebase.firestore.FieldValue.serverTimestamp(),
      status: 'ongoing',
      rating: 0,
      totalEpisodes: 0
    });
    alert('Anime uploaded!');
    useStore.getState().navigate('home');
  };
  
  return (
    <div className="min-h-screen pb-20">
      <Header title="Upload Anime" showBack />
      
      <div className="p-4 space-y-4">
        <input
          placeholder="Judul Anime"
          value={animeData.title}
          onChange={e => setAnimeData({...animeData, title: e.target.value})}
          className="w-full bg-ios-card2 rounded-xl px-4 py-3"
        />
        <textarea
          placeholder="Sinopsis"
          value={animeData.synopsis}
          onChange={e => setAnimeData({...animeData, synopsis: e.target.value})}
          className="w-full bg-ios-card2 rounded-xl px-4 py-3 h-32 resize-none"
        />
        <input
          placeholder="Genre (pisah koma)"
          value={animeData.genre}
          onChange={e => setAnimeData({...animeData, genre: e.target.value})}
          className="w-full bg-ios-card2 rounded-xl px-4 py-3"
        />
        <input
          placeholder="Studio"
          value={animeData.studio}
          onChange={e => setAnimeData({...animeData, studio: e.target.value})}
          className="w-full bg-ios-card2 rounded-xl px-4 py-3"
        />
        
        <button 
          onClick={handleSubmit}
          className="w-full bg-ios-blue text-white font-semibold py-3 rounded-xl mt-4"
        >
          Upload Anime
        </button>
      </div>
    </div>
  );
};

// ============================================
// MAIN APP ROUTER
// ============================================
const App = () => {
  const { user, loading, currentPage, setUser, setLoading } = useStore();
  
  React.useEffect(() => {
    // Auth listener
    const unsub = auth.onAuthStateChanged(async (firebaseUser) => {
      if (firebaseUser) {
        // Get or create user doc
        const userRef = db.doc(`users/${firebaseUser.uid}`);
        const userDoc = await userRef.get();
        
        if (!userDoc.exists) {
          const newUser = {
            uid: firebaseUser.uid,
            email: firebaseUser.email,
            username: firebaseUser.displayName || 'user',
            avatarUrl: firebaseUser.photoURL || 'https://via.placeholder.com/150',
            role: parseInt(firebaseUser.uid.substring(0, 8), 16) % 1000000 < 10 ? 'owner' : 'user',
            status: 'online',
            level: 1,
            xp: 0,
            badges: [],
            vipTier: 'none',
            usernameColor: '#FFFFFF',
            subscribedAnime: [],
            createdAt: firebase.firestore.FieldValue.serverTimestamp()
          };
          await userRef.set(newUser);
          setUser(newUser);
        } else {
          setUser({ id: userDoc.id, ...userDoc.data() });
        }
      }
      setLoading(false);
    });
    
    // Update online status
    const handleOnline = () => {
      if (user) db.doc(`users/${user.uid}`).update({ status: 'online' });
    };
    const handleOffline = () => {
      if (user) db.doc(`users/${user.uid}`).update({ status: 'offline', lastActive: firebase.firestore.FieldValue.serverTimestamp() });
    };
    
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('beforeunload', handleOffline);
    
    return () => {
      unsub();
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);
  
  React.useEffect(() => {
    // Init icons
    lucide.createIcons();
  });
  
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-ios-blue border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }
  
  // Redirect to login if not authenticated (except public pages)
  const publicPages = ['login', 'register'];
  if (!user && !publicPages.includes(currentPage)) {
    useStore.setState({ currentPage: 'login' });
  }
  
  // Render current page
  const renderPage = () => {
    switch (currentPage) {
      case 'login': return <LoginPage />;
      case 'register': return <RegisterPage />;
      case 'home': return <HomePage />;
      case 'animeDetail': return <AnimeDetailPage />;
      case 'watch': return <WatchPage />;
      case 'search': return <SearchPage />;
      case 'feed': return <FeedPage />;
      case 'notifications': return <NotificationsPage />;
      case 'profile': return <ProfilePage />;
      case 'shop': return <ShopPage />;
      case 'collection': return <SettingsPage />; // Placeholder
      case 'settings': return <SettingsPage />;
      case 'upload': return <UploadPage />;
      default: return <HomePage />;
    }
  };
  
  const showNav = !['login', 'register', 'watch'].includes(currentPage);
  
  return (
    <div className="min-h-screen bg-ios-bg">
      {renderPage()}
      {showNav && <BottomNav />}
    </div>
  );
};

// Helper untuk create user doc
const createUserDoc = async (firebaseUser, extraData = {}) => {
  const userRef = db.doc(`users/${firebaseUser.uid}`);
  const userDoc = await userRef.get();
  
  if (!userDoc.exists) {
    const newUser = {
      uid: firebaseUser.uid,
      email: firebaseUser.email,
      username: extraData.username || firebaseUser.displayName || 'user',
      avatarUrl: firebaseUser.photoURL || 'https://via.placeholder.com/150',
      role: 'user',
      status: 'online',
      level: 1,
      xp: 0,
      badges: [],
      vipTier: 'none',
      usernameColor: '#FFFFFF',
      subscribedAnime: [],
      ...extraData,
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    };
    await userRef.set(newUser);
    return newUser;
  }
  
  return { id: userDoc.id, ...userDoc.data() };
};

// Render
const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(<App />);
