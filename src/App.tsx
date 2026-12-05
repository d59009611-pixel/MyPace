import { useEffect, useMemo, useRef, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import {
  ArrowLeft, ArrowUpRight, BookOpen, Camera, Check, ChevronDown, Clock3, Coffee,
  Compass, Crown, Heart, Instagram, Leaf, Menu, MapPin, Moon, Plus, Search,
  Share2, ShoppingBag, Sparkles, Star, Store, Sun, ThumbsDown, ThumbsUp,
  Trash2, Users, UtensilsCrossed, X,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import {
  categories, moods, seedPlaces,
  type Category, type Mood, type Place, type PriceLevel, type Review,
} from '@/data/places';
import {
  translations, categoryLabels, moodLabels, langNames, langFlags, type Lang,
} from '@/lib/i18n';
import { LangContext, useLang } from '@/lib/lang-context';

type View = 'home' | 'results' | 'about' | 'owner' | 'favorites' | 'admin';
type Modal = 'auth' | 'add' | null;
type AuthMode = 'signin' | 'signup';
type SortMode = 'rating' | 'alpha' | 'price';
type PriceFilter = 'all' | 'low' | 'mid' | 'high';

const categoryIcons: Partial<Record<Category, JSX.Element>> = {
  Coffee: <Coffee size={14} />,
  Food: <UtensilsCrossed size={14} />,
  'Photo spot': <Camera size={14} />,
  Shopping: <ShoppingBag size={14} />,
  Beauty: <Sparkles size={14} />,
};

const moodIcons: Partial<Record<Mood, JSX.Element>> = {
  Cozy: <Coffee size={15} />,
  Romantic: <Heart size={15} />,
  Aesthetic: <Sparkles size={15} />,
  Luxury: <Crown size={15} />,
  Night: <Moon size={15} />,
  Study: <BookOpen size={15} />,
  Friends: <Users size={15} />,
};

type FormState = {
  name: string; description: string; address: string; district: string;
  hours: string; instagram_url: string; phone: string; latitude: string;
  longitude: string; category: Category; moods: Mood[]; price_level: PriceLevel;
};

const blankForm: FormState = {
  name: '', description: '', address: '', district: 'Центр',
  hours: 'Ежедневно · 09:00–22:00', instagram_url: '', phone: '',
  latitude: '', longitude: '', category: 'Coffee', moods: [], price_level: '$$',
};

type SessionUser = { id: string; email: string; name: string; avatar: string } | null;

function App() {
  const [view, setView] = useState<View>('home');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [places, setPlaces] = useState<Place[]>(seedPlaces);
  const [selectedPlace, setSelectedPlace] = useState<Place | null>(null);
  const [selectedCategories, setSelectedCategories] = useState<Category[]>([]);
  const [selectedMoods, setSelectedMoods] = useState<Mood[]>([]);
  const [search, setSearch] = useState('');
  const [sortMode, setSortMode] = useState<SortMode>('rating');
  const [priceFilter, setPriceFilter] = useState<PriceFilter>('all');
  const [modal, setModal] = useState<Modal>(null);
  const [authMode, setAuthMode] = useState<AuthMode>('signin');
  const [sessionUser, setSessionUser] = useState<SessionUser>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [notice, setNotice] = useState('');
  const [ownerPlaces, setOwnerPlaces] = useState<Place[]>([]);
  const [placesLoading, setPlacesLoading] = useState(true);
  const [placesError, setPlacesError] = useState(false);
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [lang, setLang] = useState<Lang>(() => {
    const stored = window.localStorage.getItem('myplace-lang');
    return stored === 'ru' || stored === 'uz' || stored === 'en' ? stored : 'ru';
  });
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const stored = window.localStorage.getItem('myplace-theme');
    return stored === 'dark' ? 'dark' : 'light';
  });
  const [langOpen, setLangOpen] = useState(false);
  const langRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (theme === 'dark') document.documentElement.classList.add('dark');
    else document.documentElement.classList.remove('dark');
    window.localStorage.setItem('myplace-theme', theme);
  }, [theme]);

  const toggleTheme = () => setTheme((c) => (c === 'dark' ? 'light' : 'dark'));

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (langRef.current && !langRef.current.contains(e.target as Node)) setLangOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  useEffect(() => { window.localStorage.setItem('myplace-lang', lang); }, [lang]);
  const t = (key: string) => translations[lang][key] ?? translations.ru[key] ?? key;
  const categoryLabel = (c: Category) => categoryLabels[lang][c];
  const moodLabel = (m: Mood) => moodLabels[lang][m];

  // Load places from Supabase
  const loadPlaces = () => {
    let mounted = true;
    setPlacesLoading(true);
    setPlacesError(false);
    void (async () => {
      try {
        const { data, error } = await supabase
          .from('places')
          .select('*')
          .eq('status', 'approved')
          .order('created_at', { ascending: false });
        if (error) throw error;
        if (mounted && data?.length) setPlaces(data as Place[]);
        if (mounted) setPlacesLoading(false);
      } catch {
        if (mounted) { setPlacesError(true); setPlacesLoading(false); }
      }
    })();
    return () => { mounted = false; };
  };
  useEffect(() => loadPlaces(), []);

  // Auth state
  useEffect(() => {
    let mounted = true;
    void supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      const u = data.session?.user;
      if (u) {
        setSessionUser({
          id: u.id,
          email: u.email ?? '',
          name: (u.user_metadata?.full_name as string) || (u.email ?? '').slice(0, 1).toUpperCase(),
          avatar: (u.user_metadata?.avatar_url as string) || '',
        });
      }
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      const u = session?.user;
      if (u) {
        setSessionUser({
          id: u.id,
          email: u.email ?? '',
          name: (u.user_metadata?.full_name as string) || (u.email ?? '').slice(0, 1).toUpperCase(),
          avatar: (u.user_metadata?.avatar_url as string) || '',
        });
      } else {
        setSessionUser(null);
      }
    });
    return () => { mounted = false; listener.subscription.unsubscribe(); };
  }, []);

  // Load favorites from DB when logged in, otherwise from localStorage
  useEffect(() => {
    if (sessionUser) {
      void (async () => {
        const { data } = await supabase.from('favorites').select('place_id');
        if (data) setFavoriteIds(data.map((r: { place_id: string }) => r.place_id));
      })();
    } else {
      try {
        setFavoriteIds(JSON.parse(window.localStorage.getItem('myplace-favorites') ?? '[]'));
      } catch { setFavoriteIds([]); }
    }
  }, [sessionUser]);

  useEffect(() => {
    if (!sessionUser) {
      window.localStorage.setItem('myplace-favorites', JSON.stringify(favoriteIds));
    }
  }, [favoriteIds, sessionUser]);

  const toggleFavorite = async (id: string) => {
    if (sessionUser) {
      const isFav = favoriteIds.includes(id);
      setFavoriteIds((c) => isFav ? c.filter((i) => i !== id) : [...c, id]);
      if (isFav) {
        await supabase.from('favorites').delete().eq('place_id', id).eq('user_id', sessionUser.email ? (await supabase.auth.getUser()).data.user?.id : '');
      } else {
        const { data: userData } = await supabase.auth.getUser();
        if (userData.user) await supabase.from('favorites').insert({ place_id: id, user_id: userData.user.id });
      }
    } else {
      setFavoriteIds((c) => c.includes(id) ? c.filter((i) => i !== id) : [...c, id]);
    }
  };

  // Owner places
  useEffect(() => {
    if (!sessionUser) { setOwnerPlaces([]); return; }
    void supabase.from('places').select('*').order('created_at', { ascending: false })
      .then(({ data }) => setOwnerPlaces((data ?? []) as Place[]));
  }, [sessionUser]);

  // History
  useEffect(() => {
    window.history.replaceState({ view: 'home', placeId: null }, '', '#home');
    const onPopState = (event: PopStateEvent) => {
      const state = event.state as { view: View; placeId: string | null } | null;
      if (!state) { setSelectedPlace(null); setView('home'); return; }
      setView(state.view);
      setSelectedPlace(state.placeId ? places.find((p) => p.id === state.placeId) ?? null : null);
      setMobileOpen(false);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [places]);

  const pushHistory = (nextView: View, placeId: string | null) => {
    const hash = placeId ? `#place-${placeId}` : `#${nextView}`;
    window.history.pushState({ view: nextView, placeId }, '', hash);
  };

  const priceLevelToNum = (p: PriceLevel) => p === '$' ? 1 : p === '$$' ? 2 : 3;

  const filteredPlaces = useMemo(() => {
    let result = places.filter((place) => {
      const matchesCat = selectedCategories.length === 0 || selectedCategories.includes(place.category);
      const matchesMood = selectedMoods.length === 0 || selectedMoods.some((m) => place.moods.includes(m));
      const query = search.trim().toLowerCase();
      const matchesSearch = !query || `${place.name} ${place.description} ${place.address} ${place.district}`.toLowerCase().includes(query);
      const pn = priceLevelToNum(place.price_level);
      const matchesPrice = priceFilter === 'all' || (priceFilter === 'low' && pn === 1) || (priceFilter === 'mid' && pn === 2) || (priceFilter === 'high' && pn === 3);
      return matchesCat && matchesMood && matchesSearch && matchesPrice;
    });
    result = [...result].sort((a, b) => {
      if (sortMode === 'rating') return (b.rating_avg ?? 0) - (a.rating_avg ?? 0);
      if (sortMode === 'alpha') return a.name.localeCompare(b.name);
      if (sortMode === 'price') return priceLevelToNum(a.price_level) - priceLevelToNum(b.price_level);
      return 0;
    });
    return result;
  }, [places, selectedCategories, selectedMoods, search, sortMode, priceFilter]);

  const goTo = (nextView: View) => {
    setSelectedPlace(null); setView(nextView), setMobileOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' }); pushHistory(nextView, null);
  };
  const toggleCategory = (c: Category) => setSelectedCategories((cur) => cur.includes(c) ? cur.filter((i) => i !== c) : [...cur, c]);
  const toggleMood = (m: Mood) => setSelectedMoods((cur) => cur.includes(m) ? cur.filter((i) => i !== m) : [...cur, m]);
  const showNotice = (msg: string) => { setNotice(msg); window.setTimeout(() => setNotice(''), 3600); };
  const openPlace = (place: Place) => { setSelectedPlace(place); window.scrollTo({ top: 0, behavior: 'smooth' }); pushHistory(view, place.id); };

  const submitAuth = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setAuthLoading(true); setNotice('');
    const form = new FormData(event.currentTarget);
    const email = String(form.get('email') ?? '').trim();
    const password = String(form.get('password') ?? '');
    const result = authMode === 'signup'
      ? await supabase.auth.signUp({ email, password })
      : await supabase.auth.signInWithPassword({ email, password });
    setAuthLoading(false);
    if (result.error) {
      setNotice(result.error.message.includes('already registered') ? t('auth.errorRegistered') : t('auth.errorGeneric'));
      return;
    }
    setModal(null);
    showNotice(authMode === 'signup' ? t('auth.noticeSignedUp') : t('auth.noticeSignedIn'));
  };

  const signInWithGoogle = async () => {
    setAuthLoading(true);
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { queryParams: { prompt: 'select_account' } },
    });
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setOwnerPlaces([]); showNotice(t('auth.noticeSignedOut'));
  };

  const sharePlace = async (place: Place) => {
    const url = `${window.location.origin}/#place-${place.id}`;
    try {
      await navigator.clipboard.writeText(url);
      showNotice(t('detail.shareCopied'));
    } catch { /* ignore */ }
  };

  // Check for admin path (supports both /panel-x7k2m and #...panel-x7k2m)
  useEffect(() => {
    const check = window.location.pathname === '/panel-x7k2m' || window.location.hash.includes('panel-x7k2m');
    if (check) setView('admin');
  }, []);

  return (
    <LangContext.Provider value={{ lang, setLang, t, categoryLabel, moodLabel }}>
    <div className="app-shell">
      <header className="site-header">
        <button className="wordmark" onClick={() => { setSelectedPlace(null); goTo('home'); }}>MY PLACE<span>.</span></button>
        <button className="mobile-menu-button" onClick={() => setMobileOpen(!mobileOpen)} aria-label="Menu">{mobileOpen ? <X size={24} /> : <Menu size={24} />}</button>
        <nav className={`main-nav ${mobileOpen ? 'is-open' : ''}`}>
          <button className={view === 'home' && !selectedPlace ? 'active' : ''} onClick={() => { setSelectedPlace(null); goTo('home'); }}>{t('nav.explore')}</button>
          <button className={view === 'about' ? 'active' : ''} onClick={() => { setSelectedPlace(null); goTo('about'); }}>{t('nav.about')}</button>
          <button className={`nav-favorites ${view === 'favorites' ? 'active' : ''}`} onClick={() => goTo('favorites')}><Heart size={16} /> {t('nav.favorites')}{favoriteIds.length ? ` (${favoriteIds.length})` : ''}</button>
          <button className="nav-owner" onClick={() => sessionUser ? goTo('owner') : setModal('auth')}><Plus size={16} /> {t('nav.addPlace')}</button>
          {sessionUser ? (
            <button className="account-pill" onClick={() => goTo('owner')}>
              {sessionUser.avatar ? <img src={sessionUser.avatar} alt="" className="account-avatar" /> : <span>{sessionUser.name.slice(0, 1).toUpperCase()}</span>}
              {sessionUser.name}
            </button>
          ) : (
            <button className="login-link" onClick={() => setModal('auth')}>{t('nav.login')}</button>
          )}
          <div className="lang-dropdown" ref={langRef}>
            <button className={`lang-dropdown-trigger ${langOpen ? 'is-open' : ''}`} onClick={() => setLangOpen(!langOpen)}>
              <span className="lang-flag">{langFlags[lang]}</span>
              <span className="lang-code">{langNames[lang]}</span>
              <ChevronDown size={14} className={`lang-chevron ${langOpen ? 'is-open' : ''}`} />
            </button>
            {langOpen && (
              <div className="lang-dropdown-menu">
                {(['ru', 'uz', 'en'] as Lang[]).map((code) => (
                  <button key={code} className={lang === code ? 'active' : ''} onClick={() => { setLang(code); setLangOpen(false); }}>
                    <span className="lang-flag">{langFlags[code]}</span>
                    <span className="lang-code">{langNames[code]}</span>
                    {lang === code && <Check size={14} />}
                  </button>
                ))}
              </div>
            )}
          </div>
          <button className="theme-toggle" onClick={toggleTheme} aria-label="Theme">{theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}</button>
        </nav>
      </header>

      {selectedPlace ? (
        <PlaceDetail place={selectedPlace} allPlaces={places} onOpenPlace={openPlace} onBack={() => { setSelectedPlace(null); pushHistory(view, null); }} onShare={sharePlace} sessionUser={sessionUser} onLoginClick={() => setModal('auth')} />
      ) : view === 'home' ? (
        <HomePage places={places} placesLoading={placesLoading} placesError={placesError} onRetry={loadPlaces} favoriteIds={favoriteIds} onToggleFavorite={toggleFavorite} selectedCategories={selectedCategories} selectedMoods={selectedMoods} toggleCategory={toggleCategory} toggleMood={toggleMood} onExplore={() => goTo('results')} onPlace={openPlace} sessionUser={sessionUser} />
      ) : view === 'results' ? (
        <ResultsPage places={filteredPlaces} placesLoading={placesLoading} placesError={placesError} onRetry={loadPlaces} favoriteIds={favoriteIds} onToggleFavorite={toggleFavorite} selectedCategories={selectedCategories} selectedMoods={selectedMoods} search={search} setSearch={setSearch} sortMode={sortMode} setSortMode={setSortMode} priceFilter={priceFilter} setPriceFilter={setPriceFilter} toggleCategory={toggleCategory} toggleMood={toggleMood} onPlace={openPlace} onClear={() => { setSelectedCategories([]); setSelectedMoods([]); setSearch(''); setPriceFilter('all'); setSortMode('rating'); }} sessionUser={sessionUser} />
      ) : view === 'about' ? (
        <AboutPage onExplore={() => goTo('results')} />
      ) : view === 'favorites' ? (
        <FavoritesPage places={places.filter((p) => favoriteIds.includes(p.id))} favoriteIds={favoriteIds} onToggleFavorite={toggleFavorite} onPlace={openPlace} onExplore={() => goTo('results')} sessionUser={sessionUser} />
      ) : view === 'admin' ? (
        <AdminPage sessionUser={sessionUser} onSignOut={signOut} />
      ) : (
        <OwnerPage email={sessionUser?.email ?? null} places={ownerPlaces} onAdd={() => setModal('add')} onSignOut={signOut} />
      )}

      <footer className="site-footer">
        <div className="footer-mark">MY PLACE<span>.</span></div>
        <p>{t('footer.tagline')}</p>
        <div className="footer-right">SAMARKAND · 2025</div>
      </footer>
      {modal === 'auth' && <AuthModal mode={authMode} loading={authLoading} notice={notice} onClose={() => { setModal(null); setNotice(''); }} onModeChange={(m) => { setAuthMode(m); setNotice(''); }} onSubmit={submitAuth} onGoogle={signInWithGoogle} />}
      {modal === 'add' && <AddPlaceModal onClose={() => setModal(null)} onSubmitted={(place) => { setOwnerPlaces((c) => [place, ...c]); setModal(null); showNotice(t('toast.submitted')); }} />}
      {notice && <div className="toast"><Check size={18} />{notice}</div>}
    </div>
    </LangContext.Provider>
  );
}

function HomePage({ places, placesLoading, placesError, onRetry, favoriteIds, onToggleFavorite, selectedCategories, selectedMoods, toggleCategory, toggleMood, onExplore, onPlace, sessionUser }: { places: Place[]; placesLoading: boolean; placesError: boolean; onRetry: () => void; favoriteIds: string[]; onToggleFavorite: (id: string) => void; selectedCategories: Category[]; selectedMoods: Mood[]; toggleCategory: (c: Category) => void; toggleMood: (m: Mood) => void; onExplore: () => void; onPlace: (p: Place) => void; sessionUser: SessionUser }) {
  const { t, categoryLabel, moodLabel } = useLang();
  return (
    <main>
      <section className="hero-section">
        <div className="hero-copy">
          <p className="eyebrow"><Compass size={16} /> {t('hero.eyebrow')}</p>
          <h1>{t('hero.title1')}<br /><em>{t('hero.titleEm')}</em></h1>
          <p className="hero-subtitle">{t('hero.subtitle')}</p>
          <button className="primary-button" onClick={onExplore}>{t('hero.cta')} <ArrowUpRight size={18} /></button>
          <p className="script-line">Discover places. Discover the city.</p>
        </div>
        <div className="hero-image-wrap">
          <img src="https://images.pexels.com/photos/5964318/pexels-photo-5964318.jpeg?auto=compress&cs=tinysrgb&h=650&w=940" alt="Samarkand architecture" />
          <div className="hero-image-note">01 / 05<br /><span>{t('hero.imageNote1')}<br />{t('hero.imageNote2')}</span></div>
        </div>
      </section>
      <section className="discovery-section">
        <div className="section-heading">
          <p className="eyebrow">{t('discovery.eyebrow')}</p>
          <h2>{t('discovery.title')}</h2>
          <p>{t('discovery.subtitle')}</p>
        </div>
        <FilterGroup title={t('filter.place')} options={categories} selected={selectedCategories} onToggle={toggleCategory} icons={categoryIcons} labelFor={categoryLabel} />
        <FilterGroup title={t('filter.moodHome')} options={moods} selected={selectedMoods} onToggle={toggleMood} icons={moodIcons} labelFor={moodLabel} />
        <button className="outline-button discover-button" onClick={onExplore}>{t('discovery.cta')} <ArrowUpRight size={18} /></button>
      </section>
      <section className="editorial-section">
        <div><p className="eyebrow">{t('editorial.eyebrow')}</p><h2>{t('editorial.title1')}<br /><em>{t('editorial.titleEm')}</em></h2></div>
        <div className="editorial-text"><p>{t('editorial.text')}</p><button className="text-link" onClick={onExplore}>{t('editorial.cta')} <ArrowUpRight size={16} /></button></div>
        <img src="https://images.pexels.com/photos/37257322/pexels-photo-37257322.jpeg?auto=compress&cs=tinysrgb&h=650&w=940" alt="Samarkand mosaic details" />
      </section>
      <section className="mini-grid-section">
        <div className="section-heading"><p className="eyebrow">{t('miniGrid.eyebrow')}</p><h2>{t('miniGrid.title')}</h2></div>
        <div className="mini-grid">
          {placesError ? (
            <div className="empty-state"><X size={28} /><h3>{t('errors.loadTitle')}</h3><p>{t('errors.loadText')}</p><button className="outline-button" onClick={onRetry}>{t('errors.retry')}</button></div>
          ) : placesLoading ? Array.from({ length: 3 }).map((_, i) => <div key={i} className="skeleton-card compact-card" />)
          : places.slice(0, 3).map((place) => <PlaceCard key={place.id} place={place} onClick={onPlace} compact isFavorite={favoriteIds.includes(place.id)} onToggleFavorite={onToggleFavorite} />)}
        </div>
      </section>
    </main>
  );
}

function FilterGroup<T extends string>({ title, options, selected, onToggle, icons, labelFor }: { title: string; options: T[]; selected: T[]; onToggle: (item: T) => void; icons?: Partial<Record<T, JSX.Element>>; labelFor?: (option: T) => string }) {
  return (
    <div className="filter-group">
      <span className="filter-label">{title}</span>
      <div className="filter-options">
        {options.map((option) => (
          <button key={option} className={selected.includes(option) ? 'filter-chip selected' : 'filter-chip'} onClick={() => onToggle(option)}>
            {icons?.[option]}{labelFor ? labelFor(option) : option}<span>{selected.includes(option) ? '×' : '+'}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

function ResultsPage({ places, placesLoading, placesError, onRetry, favoriteIds, onToggleFavorite, selectedCategories, selectedMoods, search, setSearch, sortMode, setSortMode, priceFilter, setPriceFilter, toggleCategory, toggleMood, onPlace, onClear, sessionUser }: {
  places: Place[]; placesLoading: boolean; placesError: boolean; onRetry: () => void; favoriteIds: string[]; onToggleFavorite: (id: string) => void;
  selectedCategories: Category[]; selectedMoods: Mood[]; search: string; setSearch: (v: string) => void;
  sortMode: SortMode; setSortMode: (m: SortMode) => void; priceFilter: PriceFilter; setPriceFilter: (f: PriceFilter) => void;
  toggleCategory: (c: Category) => void; toggleMood: (m: Mood) => void; onPlace: (p: Place) => void;
  onClear: () => void; sessionUser: SessionUser;
}) {
  const { t, categoryLabel, moodLabel } = useLang();
  const PAGE_SIZE = 12;
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  useEffect(() => { setVisibleCount(PAGE_SIZE); }, [places.length, selectedCategories, selectedMoods, search, priceFilter]);
  const visiblePlaces = places.slice(0, visibleCount);
  return (
    <main className="results-page">
      <div className="results-intro">
        <div><p className="eyebrow">{t('results.eyebrow')}</p><h1>{t('results.title1')}<br /><em>{t('results.titleEm')}</em></h1></div>
        <p className="results-description">{t('results.description')}</p>
      </div>
      <div className="search-row">
        <div className="search-box"><Search size={20} /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t('results.searchPlaceholder')} /></div>
        <div className="results-count">{places.length} {t('results.count')}</div>
      </div>
      <div className="catalog-filters">
        <FilterGroup title={t('filter.category')} options={categories} selected={selectedCategories} onToggle={toggleCategory} icons={categoryIcons} labelFor={categoryLabel} />
        <FilterGroup title={t('filter.moodResults')} options={moods} selected={selectedMoods} onToggle={toggleMood} icons={moodIcons} labelFor={moodLabel} />
        <div className="filter-group">
          <span className="filter-label">{t('sort.label')}</span>
          <select className="sort-select" value={sortMode} onChange={(e) => setSortMode(e.target.value as SortMode)}>
            <option value="rating">{t('sort.rating')}</option>
            <option value="alpha">{t('sort.alpha')}</option>
            <option value="price">{t('sort.price')}</option>
          </select>
        </div>
        <div className="filter-group">
          <span className="filter-label">{t('priceFilter.label')}</span>
          <div className="filter-options">
            {(['all', 'low', 'mid', 'high'] as PriceFilter[]).map((f) => (
              <button key={f} className={priceFilter === f ? 'filter-chip selected' : 'filter-chip'} onClick={() => setPriceFilter(f)}>
                {t(`priceFilter.${f}`)}
              </button>
            ))}
          </div>
        </div>
        <button className="clear-filter" onClick={onClear}>{t('results.clearFilters')}</button>
      </div>
      {placesError ? (
        <div className="empty-state"><X size={28} /><h3>{t('errors.loadTitle')}</h3><p>{t('errors.loadText')}</p><button className="outline-button" onClick={onRetry}>{t('errors.retry')}</button></div>
      ) : placesLoading ? (
        <div className="catalog-grid">{Array.from({ length: 6 }).map((_, i) => <div key={i} className="skeleton-card" />)}</div>
      ) : places.length ? (
        <>
          <div className="catalog-grid">{visiblePlaces.map((place) => <PlaceCard key={place.id} place={place} onClick={onPlace} isFavorite={favoriteIds.includes(place.id)} onToggleFavorite={onToggleFavorite} />)}</div>
          {visibleCount < places.length && (
            <div className="load-more-row">
              <button className="outline-button" onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}>
                {t('results.loadMore')} ({places.length - visibleCount})
              </button>
            </div>
          )}
        </>
      ) : (
        <div className="empty-state"><Leaf size={28} /><h3>{t('results.emptyTitle')}</h3><p>{t('results.emptyText')}</p><button className="outline-button" onClick={onClear}>{t('results.emptyCta')}</button></div>
      )}
    </main>
  );
}

function FavoritesPage({ places, favoriteIds, onToggleFavorite, onPlace, onExplore, sessionUser }: { places: Place[]; favoriteIds: string[]; onToggleFavorite: (id: string) => void; onPlace: (p: Place) => void; onExplore: () => void; sessionUser: SessionUser }) {
  const { t } = useLang();
  return (
    <main className="results-page">
      <div className="results-intro">
        <div><p className="eyebrow">{t('favorites.eyebrow')}</p><h1>{t('favorites.title1')}<br /><em>{t('favorites.titleEm')}</em></h1></div>
        <p className="results-description">{sessionUser ? t('favorites.description') : t('reviews.loginToFav')}</p>
      </div>
      {places.length ? (
        <div className="catalog-grid">{places.map((place) => <PlaceCard key={place.id} place={place} onClick={onPlace} isFavorite={favoriteIds.includes(place.id)} onToggleFavorite={onToggleFavorite} />)}</div>
      ) : (
        <div className="empty-state"><Heart size={28} /><h3>{t('favorites.emptyTitle')}</h3><p>{t('favorites.emptyText')}</p><button className="outline-button" onClick={onExplore}>{t('favorites.emptyCta')}</button></div>
      )}
    </main>
  );
}

function PlaceCard({ place, onClick, compact = false, isFavorite = false, onToggleFavorite }: { place: Place; onClick: (p: Place) => void; compact?: boolean; isFavorite?: boolean; onToggleFavorite?: (id: string) => void }) {
  const { t, categoryLabel } = useLang();
  return (
    <article className={`place-card ${compact ? 'compact-card' : ''}`} onClick={() => onClick(place)}>
      <div className="card-image">
        <img src={place.image_urls[0]} alt={place.name} loading="lazy" />
        <button className={`heart-button ${isFavorite ? 'is-active' : ''}`} aria-label={isFavorite ? t('card.favoriteRemove') : t('card.favoriteAdd')} onClick={(e) => { e.stopPropagation(); onToggleFavorite?.(place.id); }}><Heart size={18} fill={isFavorite ? 'currentColor' : 'none'} /></button>
        <span className="card-category">{categoryLabel(place.category)}</span>
      </div>
      <div className="card-content">
        <div className="card-title-row"><h3>{place.name}</h3><span className="price-tag">{place.price_level}</span></div>
        <p>{place.description}</p>
        <div className="card-meta">
          <span><MapPin size={14} /> {place.district}</span>
          {place.rating_count ? <span className="card-rating"><Star size={14} fill="currentColor" /> {place.rating_avg?.toFixed(1)}</span> : <span>{place.moods[0]}</span>}
        </div>
      </div>
    </article>
  );
}

function StarRating({ value, size = 16 }: { value: number; size?: number }) {
  return <span className="star-rating">{[1, 2, 3, 4, 5].map((n) => <Star key={n} size={size} fill={value >= n - 0.25 ? 'currentColor' : 'none'} />)}</span>;
}

function StarPicker({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return <div className="star-picker">{[1, 2, 3, 4, 5].map((n) => <button type="button" key={n} onClick={() => onChange(n)} aria-label={`${n}`}><Star size={22} fill={value >= n ? 'currentColor' : 'none'} /></button>)}</div>;
}

function PlaceDetail({ place, allPlaces, onOpenPlace, onBack, onShare, sessionUser, onLoginClick }: { place: Place; allPlaces: Place[]; onOpenPlace: (p: Place) => void; onBack: () => void; onShare: (p: Place) => void; sessionUser: SessionUser; onLoginClick: () => void }) {
  const { t, categoryLabel, moodLabel, lang } = useLang();
  const similarPlaces = useMemo(
    () => allPlaces.filter((p) => p.id !== place.id && p.category === place.category).slice(0, 3),
    [allPlaces, place.id, place.category],
  );
  const [reviews, setReviews] = useState<Review[]>([]);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [ratingAvg, setRatingAvg] = useState(place.rating_avg ?? 0);
  const [ratingCount, setRatingCount] = useState(place.rating_count ?? 0);
  const [reviewName, setReviewName] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewError, setReviewError] = useState('');
  const [reviewDone, setReviewDone] = useState(false);
  const [votedReviews, setVotedReviews] = useState<Set<string>>(new Set());

  useEffect(() => {
    let mounted = true;
    setRatingAvg(place.rating_avg ?? 0);
    setRatingCount(place.rating_count ?? 0);
    setReviewsLoading(true);
    void (async () => {
      const { data } = await supabase.from('reviews').select('*').eq('place_id', place.id).order('created_at', { ascending: false });
      if (mounted) setReviews((data ?? []) as Review[]);
      if (mounted) setReviewsLoading(false);
    })();
    return () => { mounted = false; };
  }, [place.id, place.rating_avg, place.rating_count]);

  const submitReview = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!sessionUser) { onLoginClick(); return; }
    if (!reviewComment.trim()) { setReviewError(t('reviews.validation')); return; }
    setReviewSubmitting(true); setReviewError('');
    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) { setReviewError(t('reviews.error')); setReviewSubmitting(false); return; }
    const insert = await supabase.from('reviews').insert({
      place_id: place.id,
      user_id: userData.user.id,
      author_name: sessionUser.name,
      author_avatar_url: sessionUser.avatar,
      rating: reviewRating,
      comment: reviewComment.trim(),
    }).select().maybeSingle();
    if (insert.error || !insert.data) { setReviewError(t('reviews.error')); setReviewSubmitting(false); return; }
    setReviews((c) => [insert.data as Review, ...c]);
    const updated = await supabase.from('places').select('rating_avg, rating_count').eq('id', place.id).maybeSingle();
    if (updated.data) { setRatingAvg(updated.data.rating_avg ?? 0); setRatingCount(updated.data.rating_count ?? 0); }
    setReviewComment(''); setReviewRating(5); setReviewSubmitting(false); setReviewDone(true);
  };

  const vote = async (reviewId: string, isHelpful: boolean) => {
    if (votedReviews.has(reviewId)) return;
    setVotedReviews((c) => new Set(c).add(reviewId));
    const fn = isHelpful ? 'vote_helpful' : 'vote_not_helpful';
    await supabase.rpc(fn, { review_id: reviewId });
    setReviews((c) => c.map((r) => r.id === reviewId ? { ...r, helpful_count: (r.helpful_count ?? 0) + (isHelpful ? 1 : 0), not_helpful_count: (r.not_helpful_count ?? 0) + (isHelpful ? 0 : 1) } : r));
  };

  const deleteReview = async (reviewId: string) => {
    const { error } = await supabase.from('reviews').delete().eq('id', reviewId);
    if (!error) setReviews((c) => c.filter((r) => r.id !== reviewId));
  };

  return (
    <main className="detail-page">
      <button className="back-button" onClick={onBack}><ArrowLeft size={18} /> {t('detail.back')}</button>
      <div className="detail-layout">
        <div className="detail-gallery">
          <img className="detail-main-image" src={place.image_urls[0]} alt={place.name} loading="lazy" />
          <div className="detail-stamp">MY<br />PLACE</div>
          <div className="detail-thumb-row">{place.image_urls.concat(place.image_urls[0]).slice(0, 3).map((img, i) => <img key={`${img}-${i}`} src={img} alt={`${place.name} ${i + 1}`} loading="lazy" />)}</div>
        </div>
        <div className="detail-copy">
          <p className="eyebrow">{categoryLabel(place.category)} · {place.district}</p>
          <h1>{place.name}</h1>
          {ratingCount ? <div className="rating-row"><StarRating value={ratingAvg} /><span>{ratingAvg.toFixed(1)} · {ratingCount} {t('detail.reviewsCount')}</span></div> : <p className="rating-row rating-row-empty">{t('detail.noReviews')}</p>}
          <p className="detail-description">{place.description}</p>
          <div className="tag-row">{place.moods.map((m) => <span key={m}>{moodLabel(m)}</span>)}</div>
          <div className="detail-facts">
            <div><MapPin size={20} /><span><small>{t('detail.address')}</small>{place.address}</span></div>
            <div><Clock3 size={20} /><span><small>{t('detail.hours')}</small>{place.hours}</span></div>
            {place.phone && <div><Camera size={20} /><span><small>{t('detail.phone')}</small>{place.phone}</span></div>}
            <div className="avg-check-fact"><span className="fact-price">{place.price_level}</span><span><small>{t('detail.avgCheckLabel')}</small>{t('detail.avgCheckUnit')}</span></div>
          </div>
          <div className="detail-map">
            <iframe title={`${t('detail.address')}: ${place.name}`} src={`https://www.google.com/maps?q=${encodeURIComponent(`${place.name}, ${place.address}, Самарканд`)}&output=embed`} loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
          </div>
          {place.instagram_url && <a className="instagram-link" href={place.instagram_url} target="_blank" rel="noreferrer"><Instagram size={18} /> {t('detail.instagram')} <ArrowUpRight size={16} /></a>}
          <button className="share-button" onClick={() => onShare(place)}><Share2 size={18} /> {t('detail.share')}</button>
          <div className="detail-note"><Sparkles size={18} /><span>{t('detail.verified')}<br /><small>{t('detail.addedTo')}</small></span></div>

          <section className="reviews-section">
            <h2>{t('reviews.title')}</h2>
            {reviewsLoading ? <p className="review-status">{t('reviews.loading')}</p>
            : reviews.length ? (
              <div className="review-list">
                {reviews.map((review) => (
                  <div className="review-item" key={review.id}>
                    <div className="review-head">
                      <div className="review-author">
                        {review.author_avatar_url ? <img src={review.author_avatar_url} alt="" className="review-avatar" /> : <span className="review-avatar-placeholder">{review.author_name.slice(0, 1).toUpperCase()}</span>}
                        <strong>{review.author_name}</strong>
                      </div>
                      <StarRating value={review.rating} size={13} />
                    </div>
                    <p>{review.comment}</p>
                    <div className="review-footer">
                      <span className="review-date">{new Date(review.created_at).toLocaleDateString(lang === 'ru' ? 'ru-RU' : lang === 'uz' ? 'uz-UZ' : 'en-US')}</span>
                      <div className="review-votes">
                        <button className={`vote-btn ${votedReviews.has(review.id) ? 'voted' : ''}`} onClick={() => vote(review.id, true)}><ThumbsUp size={14} /> {review.helpful_count ?? 0}</button>
                        <button className={`vote-btn ${votedReviews.has(review.id) ? 'voted' : ''}`} onClick={() => vote(review.id, false)}><ThumbsDown size={14} /> {review.not_helpful_count ?? 0}</button>
                        {sessionUser && review.user_id === (sessionUser as unknown as { id?: string }).id && (
                          <button className="vote-btn delete-btn" onClick={() => deleteReview(review.id)}><Trash2 size={14} /></button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : <p className="review-status">{t('reviews.empty')}</p>}
            {sessionUser ? (
              <form className="review-form" onSubmit={submitReview}>
                <div className="review-form-row"><StarPicker value={reviewRating} onChange={setReviewRating} /></div>
                <textarea value={reviewComment} onChange={(e) => setReviewComment(e.target.value)} placeholder={t('reviews.commentPlaceholder')} minLength={3} maxLength={600} required />
                {reviewError && <div className="form-error">{reviewError}</div>}
                <button className="outline-button" disabled={reviewSubmitting}>{reviewSubmitting ? t('reviews.submitting') : t('reviews.submit')}</button>
                {reviewDone && <p className="review-thanks">{t('reviews.thanks')}</p>}
              </form>
            ) : (
              <div className="review-login-prompt">
                <p>{t('reviews.loginToReview')}</p>
                <button className="outline-button" onClick={onLoginClick}>{t('nav.login')}</button>
              </div>
            )}
          </section>
        </div>
      </div>
      {similarPlaces.length > 0 && (
        <section className="similar-places-section">
          <h2>{t('detail.similarTitle')}</h2>
          <div className="mini-grid">
            {similarPlaces.map((p) => <PlaceCard key={p.id} place={p} onClick={onOpenPlace} compact />)}
          </div>
        </section>
      )}
    </main>
  );
}

function AboutPage({ onExplore }: { onExplore: () => void }) {
  const { t } = useLang();
  return (
    <main className="about-page">
      <section className="about-hero">
        <div><p className="eyebrow">{t('about.eyebrow')}</p><h1>{t('about.title1')}<br /><em>{t('about.titleEm')}</em></h1><p>{t('about.text')}</p><button className="primary-button" onClick={onExplore}>{t('about.cta')} <ArrowUpRight size={18} /></button></div>
        <img src="https://images.pexels.com/photos/18118656/pexels-photo-18118656.jpeg?auto=compress&cs=tinysrgb&h=650&w=940" alt="Samarkand courtyard" />
      </section>
      <section className="audience-section">
        <p className="eyebrow">{t('about.audienceEyebrow')}</p>
        <h2>{t('about.audienceTitle1')}<br /><em>{t('about.audienceTitleEm')}</em></h2>
        <div className="audience-grid">
          <div><span>01</span><h3>{t('about.studentTitle')}</h3><p>{t('about.studentText')}</p></div>
          <div><span>02</span><h3>{t('about.touristTitle')}</h3><p>{t('about.touristText')}</p></div>
          <div><span>03</span><h3>{t('about.residentTitle')}</h3><p>{t('about.residentText')}</p></div>
          <div><span>04</span><h3>{t('about.businessTitle')}</h3><p>{t('about.businessText')}</p></div>
        </div>
      </section>
    </main>
  );
}

function OwnerPage({ email, places, onAdd, onSignOut }: { email: string | null; places: Place[]; onAdd: () => void; onSignOut: () => void }) {
  const { t } = useLang();
  const statusLabel = (s: Place['status']) => s === 'pending' ? t('owner.pending') : s === 'approved' ? t('owner.approved') : t('owner.rejected');
  return (
    <main className="owner-page">
      <div className="owner-heading">
        <div><p className="eyebrow">{t('owner.eyebrow')}</p><h1>{t('owner.title1')} <em>{t('owner.titleEm')}</em></h1><p>{email}</p></div>
        <div className="owner-actions"><button className="outline-button" onClick={onSignOut}>{t('owner.signOut')}</button><button className="primary-button" onClick={onAdd}><Plus size={18} /> {t('owner.addPlace')}</button></div>
      </div>
      {places.length ? (
        <div className="owner-grid">{places.map((place) => <div className="owner-card" key={place.id}><img src={place.image_urls[0] || ''} alt={place.name} /><div><div className={`status status-${place.status}`}>{statusLabel(place.status)}</div><h3>{place.name}</h3><p>{place.address}</p></div><ChevronDown size={18} /></div>)}</div>
      ) : (
        <div className="owner-empty"><Store size={32} /><h2>{t('owner.emptyTitle')}</h2><p>{t('owner.emptyText')}</p><button className="primary-button" onClick={onAdd}>{t('owner.emptyCta')} <Plus size={18} /></button></div>
      )}
    </main>
  );
}

function AuthModal({ mode, loading, notice, onClose, onModeChange, onSubmit, onGoogle }: { mode: AuthMode; loading: boolean; notice: string; onClose: () => void; onModeChange: (m: AuthMode) => void; onSubmit: (e: FormEvent<HTMLFormElement>) => void; onGoogle: () => void }) {
  const { t } = useLang();
  return (
    <div className="modal-backdrop">
      <div className="modal-card auth-card">
        <button className="modal-close" onClick={onClose}><X size={20} /></button>
        <p className="eyebrow">{t('auth.eyebrow')}</p>
        <h2>{mode === 'signin' ? t('auth.titleSignin') : t('auth.titleSignup')}</h2>
        <p className="modal-lead">{mode === 'signin' ? t('auth.leadSignin') : t('auth.leadSignup')}</p>
        <button className="google-button" onClick={onGoogle} disabled={loading}>
          <svg width="18" height="18" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg>
          {loading ? t('auth.googleLoading') : t('auth.google')}
        </button>
        <div className="auth-divider"><span>{t('auth.or')}</span></div>
        <form onSubmit={onSubmit}>
          <label>{t('auth.email')}<input name="email" type="email" required placeholder="you@example.com" /></label>
          <label>{t('auth.password')}<input name="password" type="password" minLength={6} required placeholder={t('auth.passwordPlaceholder')} /></label>
          {notice && <div className="form-error">{notice}</div>}
          <button className="primary-button full-button" disabled={loading}>{loading ? t('auth.checking') : mode === 'signin' ? t('auth.submitSignin') : t('auth.submitSignup')} <ArrowUpRight size={18} /></button>
        </form>
        <button className="switch-auth" onClick={() => onModeChange(mode === 'signin' ? 'signup' : 'signin')}>{mode === 'signin' ? t('auth.switchToSignup') : t('auth.switchToSignin')}</button>
      </div>
    </div>
  );
}

function AddPlaceModal({ onClose, onSubmitted }: { onClose: () => void; onSubmitted: (place: Place) => void }) {
  const { t, categoryLabel, moodLabel } = useLang();
  const [form, setForm] = useState<FormState>(blankForm);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const update = (key: keyof FormState, value: string | Mood[] | Category | PriceLevel) => setForm((c) => ({ ...c, [key]: value }));
  const toggle = (m: Mood) => update('moods', form.moods.includes(m) ? form.moods.filter((i) => i !== m) : [...form.moods, m]);
  const onFile = (e: ChangeEvent<HTMLInputElement>) => {
    const next = e.target.files?.[0]; if (!next) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(next.type) || next.size > 5 * 1024 * 1024) { setError(t('addPlace.errorFileType')); return; }
    setFile(next); setPreview(URL.createObjectURL(next)); setError('');
  };
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!form.moods.length) { setError(t('addPlace.errorMoods')); return; }
    setLoading(true); setError('');
    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) { setError(t('addPlace.errorSession')); setLoading(false); return; }
    let imageUrls: string[] = [];
    if (file) {
      const path = `${userData.user.id}/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.-]/g, '-')}`;
      const upload = await supabase.storage.from('place-images').upload(path, file, { contentType: file.type, upsert: false });
      if (upload.error) { setError(t('addPlace.errorUpload')); setLoading(false); return; }
      imageUrls = [supabase.storage.from('place-images').getPublicUrl(path).data.publicUrl];
    }
    const insert = await supabase.from('places').insert({
      ...form,
      latitude: form.latitude ? parseFloat(form.latitude) : null,
      longitude: form.longitude ? parseFloat(form.longitude) : null,
      image_urls: imageUrls,
      status: 'pending',
    }).select().maybeSingle();
    setLoading(false);
    if (insert.error || !insert.data) { setError(t('addPlace.errorGeneric')); return; }
    onSubmitted(insert.data as Place);
  };
  return (
    <div className="modal-backdrop">
      <div className="modal-card add-card">
        <button className="modal-close" onClick={onClose}><X size={20} /></button>
        <div className="add-header"><div><p className="eyebrow">{t('addPlace.eyebrow')}</p><h2>{t('addPlace.title')}</h2></div><span>01 / 02</span></div>
        <form onSubmit={submit}>
          <div className="form-grid">
            <label>{t('addPlace.name')}<input value={form.name} onChange={(e) => update('name', e.target.value)} required maxLength={120} placeholder={t('addPlace.namePlaceholder')} /></label>
            <label>{t('addPlace.category')}<select value={form.category} onChange={(e) => update('category', e.target.value as Category)}>{categories.map((c) => <option key={c} value={c}>{categoryLabel(c)}</option>)}</select></label>
            <label className="full-span">{t('addPlace.description')}<textarea value={form.description} onChange={(e) => update('description', e.target.value)} required minLength={10} maxLength={2000} placeholder={t('addPlace.descriptionPlaceholder')} /></label>
            <label>{t('addPlace.address')}<input value={form.address} onChange={(e) => update('address', e.target.value)} required placeholder={t('addPlace.addressPlaceholder')} /></label>
            <label>{t('addPlace.district')}<input value={form.district} onChange={(e) => update('district', e.target.value)} required placeholder={t('addPlace.districtPlaceholder')} /></label>
            <label>{t('addPlace.hours')}<input value={form.hours} onChange={(e) => update('hours', e.target.value)} required /></label>
            <label>{t('addPlace.price')}<select value={form.price_level} onChange={(e) => update('price_level', e.target.value as PriceLevel)}><option>$</option><option>$$</option><option>$$$</option></select></label>
            <label>{t('detail.phone')}<input value={form.phone} onChange={(e) => update('phone', e.target.value)} placeholder="+998 ..." /></label>
            <label>Latitude<input value={form.latitude} onChange={(e) => update('latitude', e.target.value)} placeholder="39.652925" /></label>
            <label>Longitude<input value={form.longitude} onChange={(e) => update('longitude', e.target.value)} placeholder="66.971345" /></label>
            <label>{t('addPlace.instagram')}<input value={form.instagram_url} onChange={(e) => update('instagram_url', e.target.value)} placeholder="https://instagram.com/..." /></label>
            <div className="full-span"><span className="field-title">{t('addPlace.atmosphere')}</span><div className="form-chip-row">{moods.map((m) => <button type="button" key={m} className={form.moods.includes(m) ? 'form-chip selected' : 'form-chip'} onClick={() => toggle(m)}>{moodLabel(m)}</button>)}</div></div>
            <div className="full-span upload-field" onClick={() => fileRef.current?.click()}>{preview ? <img src={preview} alt={t('addPlace.previewAlt')} /> : <><Camera size={26} /><strong>{t('addPlace.photo')}</strong><span>{t('addPlace.photoHint')}</span></>}<input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={onFile} /></div>
          </div>
          {error && <div className="form-error">{error}</div>}
          <div className="form-submit-row"><p>{t('addPlace.moderationNote')}</p><button className="primary-button" disabled={loading}>{loading ? t('addPlace.submitting') : t('addPlace.submit')} <ArrowUpRight size={18} /></button></div>
        </form>
      </div>
    </div>
  );
}

// ── Admin Panel ──
type AdminRole = 'admin' | 'superadmin' | null;
type ProfileRow = { id: string; email: string; role: string; created_at: string };

function AdminPage({ sessionUser, onSignOut }: { sessionUser: SessionUser; onSignOut: () => void }) {
  const { categoryLabel } = useLang();
  const [places, setPlaces] = useState<Place[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [roleLoading, setRoleLoading] = useState(true);
  const [adminRole, setAdminRole] = useState<AdminRole>(null);
  const [tab, setTab] = useState<'dashboard' | 'places' | 'reviews' | 'users' | 'settings'>('dashboard');
  const [editingPlace, setEditingPlace] = useState<Place | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [profiles, setProfiles] = useState<ProfileRow[]>([]);

  // Fetch role from profiles table
  useEffect(() => {
    if (!sessionUser) { setRoleLoading(false); return; }
    let mounted = true;
    void (async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', sessionUser.id)
        .single();
      if (!mounted) return;
      if (error || !data) {
        setAdminRole(null);
      } else {
        setAdminRole(data.role === 'admin' || data.role === 'superadmin' ? data.role : null);
      }
      setRoleLoading(false);
    })();
    return () => { mounted = false; };
  }, [sessionUser]);

  // Load places + reviews only after role is confirmed
  useEffect(() => {
    if (!sessionUser || !adminRole) { setLoading(false); return; }
    let mounted = true;
    void (async () => {
      const [{ data: placesData }, { data: reviewsData }] = await Promise.all([
        supabase.from('places').select('*').order('created_at', { ascending: false }),
        supabase.from('reviews').select('*').order('created_at', { ascending: false }).limit(50),
      ]);
      if (mounted) { setPlaces((placesData ?? []) as Place[]); setReviews((reviewsData ?? []) as Review[]); setLoading(false); }
    })();
    return () => { mounted = false; };
  }, [sessionUser, adminRole]);

  // Load profiles for superadmin Users tab
  useEffect(() => {
    if (adminRole !== 'superadmin') return;
    let mounted = true;
    void (async () => {
      const { data, error } = await supabase.rpc('list_profiles');
      if (!mounted) return;
      if (!error && data) setProfiles(data as ProfileRow[]);
    })();
    return () => { mounted = false; };
  }, [adminRole]);

  const deletePlace = async (id: string) => {
    if (!confirm('Удалить место?')) return;
    await supabase.from('places').delete().eq('id', id);
    setPlaces((c) => c.filter((p) => p.id !== id));
  };

  const updatePlaceStatus = async (id: string, status: Place['status']) => {
    await supabase.from('places').update({ status }).eq('id', id);
    setPlaces((c) => c.map((p) => p.id === id ? { ...p, status } : p));
  };

  const changeUserRole = async (targetId: string, newRole: string) => {
    const { error } = await supabase.rpc('set_user_role', { target_id: targetId, new_role: newRole });
    if (error) { alert(error.message); return; }
    setProfiles((c) => c.map((p) => p.id === targetId ? { ...p, role: newRole } : p));
  };

  const avgRating = places.length ? (places.reduce((s, p) => s + (p.rating_avg ?? 0), 0) / places.length).toFixed(1) : '0';

  // While role is being checked, show a neutral loading screen
  if (!sessionUser || roleLoading) {
    return (
      <main className="results-page">
        <div className="empty-state">
          <div className="skeleton-card" style={{ minHeight: 200 }} />
        </div>
      </main>
    );
  }

  // If not admin/superadmin, show a 404 page (indistinguishable from normal 404)
  if (!adminRole) {
    return (
      <main className="results-page">
        <div className="empty-state">
          <Compass size={28} />
          <h1>404</h1>
          <p>Страница не найдена</p>
          <button className="outline-button" onClick={() => { window.history.pushState({}, '', '#home'); window.dispatchEvent(new PopStateEvent('popstate')); }}>На главную</button>
        </div>
      </main>
    );
  }

  return (
    <main className="admin-page">
      <div className="admin-layout">
        <aside className="admin-sidebar">
          <div className="admin-logo">MY PLACE<span>.</span> Admin</div>
          <nav className="admin-nav">
            <button className={tab === 'dashboard' ? 'active' : ''} onClick={() => setTab('dashboard')}>Dashboard</button>
            <button className={tab === 'places' ? 'active' : ''} onClick={() => setTab('places')}>Места</button>
            <button className={tab === 'reviews' ? 'active' : ''} onClick={() => setTab('reviews')}>Отзывы</button>
            {adminRole === 'superadmin' && (
              <button className={tab === 'users' ? 'active' : ''} onClick={() => setTab('users')}>Пользователи</button>
            )}
            <button className={tab === 'settings' ? 'active' : ''} onClick={() => setTab('settings')}>Настройки</button>
          </nav>
          <button className="admin-signout" onClick={onSignOut}>Выйти</button>
        </aside>
        <div className="admin-content">
          {loading ? <p>Загрузка…</p> : (
            <>
              {tab === 'dashboard' && (
                <div className="admin-dashboard">
                  <h1>Dashboard</h1>
                  <div className="admin-stats">
                    <div className="stat-card"><span className="stat-number">{places.length}</span><span className="stat-label">Всего мест</span></div>
                    <div className="stat-card"><span className="stat-number">{reviews.length}</span><span className="stat-label">Отзывов</span></div>
                    <div className="stat-card"><span className="stat-number">{avgRating}</span><span className="stat-label">Средний рейтинг</span></div>
                    <div className="stat-card"><span className="stat-number">{places.filter((p) => p.status === 'pending').length}</span><span className="stat-label">На модерации</span></div>
                  </div>
                </div>
              )}
              {tab === 'places' && (
                <div className="admin-places">
                  <div className="admin-section-head"><h1>Места</h1><button className="primary-button" onClick={() => setShowAddForm(true)}><Plus size={16} /> Добавить место</button></div>
                  <div className="admin-table-wrap">
                    <table className="admin-table">
                      <thead><tr><th>Название</th><th>Категория</th><th>Рейтинг</th><th>Статус</th><th>Действия</th></tr></thead>
                      <tbody>
                        {places.map((place) => (
                          <tr key={place.id}>
                            <td>{place.name}</td>
                            <td>{categoryLabel(place.category)}</td>
                            <td>{place.rating_avg?.toFixed(1) ?? '—'}</td>
                            <td><span className={`status status-${place.status}`}>{place.status}</span></td>
                            <td className="admin-actions">
                              <button onClick={() => setEditingPlace(place)}>Редакт.</button>
                              <button onClick={() => updatePlaceStatus(place.id, place.status === 'approved' ? 'pending' : 'approved')}>{place.status === 'approved' ? 'Скрыть' : 'Опубл.'}</button>
                              <button className="danger" onClick={() => deletePlace(place.id)}>Удалить</button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
              {tab === 'reviews' && (
                <div className="admin-reviews">
                  <h1>Отзывы</h1>
                  <div className="admin-reviews-list">
                    {reviews.map((review) => (
                      <div className="admin-review-item" key={review.id}>
                        <strong>{review.author_name}</strong>
                        <span className="star-rating"><Star size={12} fill="currentColor" /></span>
                        <p>{review.comment}</p>
                        <small>{new Date(review.created_at).toLocaleDateString('ru-RU')}</small>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {tab === 'users' && adminRole === 'superadmin' && (
                <div className="admin-places">
                  <div className="admin-section-head"><h1>Пользователи</h1></div>
                  <div className="admin-table-wrap">
                    <table className="admin-table">
                      <thead><tr><th>Email</th><th>Роль</th><th>Дата регистрации</th><th>Действия</th></tr></thead>
                      <tbody>
                        {profiles.map((p) => (
                          <tr key={p.id}>
                            <td>{p.email}</td>
                            <td><span className={`status status-${p.role === 'superadmin' ? 'approved' : p.role === 'admin' ? 'approved' : 'pending'}`}>{p.role}</span></td>
                            <td>{new Date(p.created_at).toLocaleDateString('ru-RU')}</td>
                            <td className="admin-actions">
                              {p.role !== 'admin' && (
                                <button onClick={() => changeUserRole(p.id, 'admin')}>Назначить admin</button>
                              )}
                              {p.role === 'admin' && (
                                <button className="danger" onClick={() => changeUserRole(p.id, 'user')}>Снять admin</button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
              {tab === 'settings' && (
                <div className="admin-settings">
                  <h1>Настройки</h1>
                  <p>Аккаунт: {sessionUser.email}</p>
                  <p>Роль: {adminRole}</p>
                </div>
              )}
            </>
          )}
        </div>
      </div>
      {editingPlace && <AdminEditModal place={editingPlace} onClose={() => setEditingPlace(null)} onSaved={() => { setEditingPlace(null); void supabase.from('places').select('*').order('created_at', { ascending: false }).then(({ data }) => setPlaces((data ?? []) as Place[])); }} />}
      {showAddForm && <AdminAddModal onClose={() => setShowAddForm(false)} onAdded={() => { setShowAddForm(false); void supabase.from('places').select('*').order('created_at', { ascending: false }).then(({ data }) => setPlaces((data ?? []) as Place[])); }} />}
    </main>
  );
}

function AdminEditModal({ place, onClose, onSaved }: { place: Place; onClose: () => void; onSaved: () => void }) {
  const { t, categoryLabel } = useLang();
  const [form, setForm] = useState({
    name: place.name, description: place.description, address: place.address,
    district: place.district, hours: place.hours, phone: place.phone ?? '',
    category: place.category, price_level: place.price_level, status: place.status,
    latitude: String(place.latitude ?? ''), longitude: String(place.longitude ?? ''),
    instagram_url: place.instagram_url ?? '',
  });
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    await supabase.from('places').update({
      ...form,
      latitude: form.latitude ? parseFloat(form.latitude) : null,
      longitude: form.longitude ? parseFloat(form.longitude) : null,
    }).eq('id', place.id);
    setSaving(false);
    onSaved();
  };

  return (
    <div className="modal-backdrop">
      <div className="modal-card add-card">
        <button className="modal-close" onClick={onClose}><X size={20} /></button>
        <div className="add-header"><div><p className="eyebrow">Редактирование</p><h2>{form.name}</h2></div></div>
        <div className="form-grid">
          <label>Название<input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
          <label>Категория<select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as Category })}>{categories.map((c) => <option key={c} value={c}>{categoryLabel(c)}</option>)}</select></label>
          <label className="full-span">Описание<textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></label>
          <label>Адрес<input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></label>
          <label>Район<input value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })} /></label>
          <label>Телефон<input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></label>
          <label>Чек<select value={form.price_level} onChange={(e) => setForm({ ...form, price_level: e.target.value as PriceLevel })}><option>$</option><option>$$</option><option>$$$</option></select></label>
          <label>Широта<input value={form.latitude} onChange={(e) => setForm({ ...form, latitude: e.target.value })} /></label>
          <label>Долгота<input value={form.longitude} onChange={(e) => setForm({ ...form, longitude: e.target.value })} /></label>
          <label>Статус<select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as Place['status'] })}><option value="approved">Опубликован</option><option value="pending">На модерации</option><option value="rejected">Отклонён</option></select></label>
        </div>
        <div className="form-submit-row">
          <button className="outline-button" onClick={onClose}>Закрыть без сохранения</button>
          <button className="primary-button" disabled={saving} onClick={save}>{saving ? 'Сохранение…' : 'Сохранить'}</button>
        </div>
      </div>
    </div>
  );
}

function AdminAddModal({ onClose, onAdded }: { onClose: () => void; onAdded: () => void }) {
  const { t, categoryLabel } = useLang();
  const [form, setForm] = useState({
    name: '', description: '', address: '', district: 'Центр', hours: 'Ежедневно · 09:00–22:00',
    phone: '', latitude: '', longitude: '', category: 'Coffee' as Category, price_level: '$$' as PriceLevel,
    instagram_url: '', moods: [] as Mood[],
  });
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState('');
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const onFile = (e: ChangeEvent<HTMLInputElement>) => {
    const next = e.target.files?.[0]; if (!next) return;
    setFile(next); setPreview(URL.createObjectURL(next));
  };

  const save = async () => {
    setSaving(true);
    const { data: userData } = await supabase.auth.getUser();
    let imageUrls: string[] = [];
    if (file && userData.user) {
      const path = `${userData.user.id}/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.-]/g, '-')}`;
      await supabase.storage.from('place-images').upload(path, file, { contentType: file.type });
      imageUrls = [supabase.storage.from('place-images').getPublicUrl(path).data.publicUrl];
    }
    await supabase.from('places').insert({
      ...form,
      latitude: form.latitude ? parseFloat(form.latitude) : null,
      longitude: form.longitude ? parseFloat(form.longitude) : null,
      image_urls: imageUrls,
      status: 'approved',
    });
    setSaving(false);
    onAdded();
  };

  return (
    <div className="modal-backdrop">
      <div className="modal-card add-card">
        <button className="modal-close" onClick={onClose}><X size={20} /></button>
        <div className="add-header"><div><p className="eyebrow">Новое место</p><h2>Добавить место</h2></div></div>
        <div className="form-grid">
          <label>Название<input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
          <label>Категория<select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as Category })}>{categories.map((c) => <option key={c} value={c}>{categoryLabel(c)}</option>)}</select></label>
          <label className="full-span">Описание<textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></label>
          <label>Адрес<input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></label>
          <label>Район<input value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })} /></label>
          <label>Телефон<input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></label>
          <label>Чек<select value={form.price_level} onChange={(e) => setForm({ ...form, price_level: e.target.value as PriceLevel })}><option>$</option><option>$$</option><option>$$$</option></select></label>
          <label>Широта<input value={form.latitude} onChange={(e) => setForm({ ...form, latitude: e.target.value })} /></label>
          <label>Долгота<input value={form.longitude} onChange={(e) => setForm({ ...form, longitude: e.target.value })} /></label>
          <label>Instagram<input value={form.instagram_url} onChange={(e) => setForm({ ...form, instagram_url: e.target.value })} /></label>
          <div className="full-span upload-field" onClick={() => fileRef.current?.click()}>{preview ? <img src={preview} alt="preview" /> : <><Camera size={26} /><strong>Загрузить фото</strong></>}<input ref={fileRef} type="file" accept="image/*" onChange={onFile} /></div>
        </div>
        <div className="form-submit-row">
          <button className="outline-button" onClick={onClose}>Закрыть без сохранения</button>
          <button className="primary-button" disabled={saving} onClick={save}>{saving ? 'Сохранение…' : 'Добавить'}</button>
        </div>
      </div>
    </div>
  );
}

export default App;
