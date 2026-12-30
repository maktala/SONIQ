import React, { useEffect, useMemo, useRef, useState } from 'react';
import { supabase } from './lib/supabase.js';

const tracks = [
  { id: 1, title: 'City Lights', artist: 'Ayo K', genre: 'Afrobeats', mood: 'New release', color: 'coral', duration: '3:24' },
  { id: 2, title: 'Nkwagala', artist: 'Mira Sol', genre: 'R&B', mood: 'Trending', color: 'violet', duration: '2:58' },
  { id: 3, title: 'On My Way', artist: 'Kwezi', genre: 'Afropop', mood: 'New release', color: 'blue', duration: '3:41' },
  { id: 4, title: 'Kampala Nights', artist: 'DJ Luma', genre: 'Dancehall', mood: 'Popular', color: 'gold', duration: '3:12' },
  { id: 5, title: 'Katonda Wange', artist: 'Nana B', genre: 'Gospel', mood: 'Featured', color: 'green', duration: '4:05' },
  { id: 6, title: 'Slow Down', artist: 'J-Rich', genre: 'R&B', mood: 'Popular', color: 'pink', duration: '3:33' }
];
const genres = ['All music', 'Afrobeats', 'Afropop', 'Dancehall', 'R&B', 'Gospel'];

function isValidUgandanMobileNumber(value) {
  const digits = String(value || '').replace(/[^0-9]/g, '');
  return /^07[0-9]{8}$/.test(digits) || /^2567[0-9]{8}$/.test(digits);
}

function Artwork({ track }) {
  if (track.coverUrl) return <img src={track.coverUrl} alt={`${track.title} cover artwork`} className="art" style={{width:'100%',height:'100%',objectFit:'cover'}} />;
  return <div className={`art art-${track.color || 'blue'}`} aria-label={`${track.title} cover artwork`}><span className="art-orbit" /><span className="art-mark">S</span><span className="art-caption">SONIQ SOUNDS</span></div>;
}

function App() {
  const [active, setActive] = useState(() => new URLSearchParams(window.location.search).has('artist') ? 'Artists' : 'Home');
  const [installPromptOpen, setInstallPromptOpen] = useState(false);
  const [genre, setGenre] = useState('All music');
  const [search, setSearch] = useState('');
  const [notice, setNotice] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [user, setUser] = useState(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState('signup');
  const [accountType, setAccountType] = useState('listener');
  const [authEmail, setAuthEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [displayName, setDisplayName] = useState('');
  const [busy, setBusy] = useState(false);
  const [authError, setAuthError] = useState('');
  const [artistName, setArtistName] = useState('');
  const [songTitle, setSongTitle] = useState('');
  const [artistEmail, setArtistEmail] = useState('');
  const [artistRole, setArtistRole] = useState('listener');
  const [applicationStatus, setApplicationStatus] = useState('');
  const [artistStatusLoading, setArtistStatusLoading] = useState(false);
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadGenre, setUploadGenre] = useState('Afrobeats');
  const [uploadDescription, setUploadDescription] = useState('');
  const [uploadPrice, setUploadPrice] = useState('1000');
  const audioInputRef = useRef(null);
  const [audioFile, setAudioFile] = useState(null);
  const [audioDebug, setAudioDebug] = useState('Waiting for MP3 selection.');

  useEffect(() => {
    function handleAudioPickerEvent(event) {
      const input = event.target;
      if (!input || input.id !== 'soniq-audio-file') return;
      const file = input.files && input.files.length ? input.files[0] : null;
      setAudioFile(file);
      setAudioDebug(file ? `EVENT ${event.type}: ${file.name} (${file.size} bytes)` : `EVENT ${event.type}: input has no file`);
      setNotice(file ? `Audio selected: ${file.name}` : 'The picker returned without an MP3 file.');
    }
    document.addEventListener('change', handleAudioPickerEvent, true);
    document.addEventListener('input', handleAudioPickerEvent, true);
    return () => {
      document.removeEventListener('change', handleAudioPickerEvent, true);
      document.removeEventListener('input', handleAudioPickerEvent, true);
    };
  }, []);

  useEffect(() => {
    function checkAfterReturn() {
      const input = document.getElementById('soniq-audio-file');
      if (!input) {
        setAudioDebug('RETURNED TO PAGE: upload input is not currently mounted.');
        return;
      }
      const file = input.files && input.files.length ? input.files[0] : null;
      setAudioFile(file);
      setAudioDebug(file ? `PAGE RETURN: ${file.name} (${file.size} bytes)` : 'PAGE RETURN: browser input contains no file.');
    }
    window.addEventListener('focus', checkAfterReturn);
    document.addEventListener('visibilitychange', checkAfterReturn);
    return () => {
      window.removeEventListener('focus', checkAfterReturn);
      document.removeEventListener('visibilitychange', checkAfterReturn);
    };
  }, [active, artistRole, artistStatusLoading]);
  const [coverFile, setCoverFile] = useState(null);
  const [rightsConfirmed, setRightsConfirmed] = useState(false);
  const [uploadBusy, setUploadBusy] = useState(false);
  const [artistTracks, setArtistTracks] = useState([]);
  const [artistTracksLoading, setArtistTracksLoading] = useState(false);
  const [artistTracksError, setArtistTracksError] = useState('');
  const [artistDashboard, setArtistDashboard] = useState({ followers: 0, totalPlays: 0, weeklyPlays: 0, topSongs: [] });
  const [artistDashboardLoading, setArtistDashboardLoading] = useState(false);
  const [artistDashboardError, setArtistDashboardError] = useState('');
  const [trackListVersion, setTrackListVersion] = useState(0);
  const [publishedTracks, setPublishedTracks] = useState([]);
  const [publishedTracksLoading, setPublishedTracksLoading] = useState(true);
  const [publishedTracksError, setPublishedTracksError] = useState('');
  const [adminTracks, setAdminTracks] = useState([]);
  const [adminTracksLoading, setAdminTracksLoading] = useState(false);
  const [adminTracksError, setAdminTracksError] = useState('');
  const [adminAudioUrls, setAdminAudioUrls] = useState({});
  const [reviewBusyId, setReviewBusyId] = useState('');
  const [reviewNotes, setReviewNotes] = useState({});
  const [listenerAudio, setListenerAudio] = useState({});
  const [activePlayerTrack, setActivePlayerTrack] = useState(null);
  const [playerMinimized, setPlayerMinimized] = useState(false);
  const playerTouchStart = useRef(null);
  const [audioActionBusy, setAudioActionBusy] = useState('');
  const [downloadLinks, setDownloadLinks] = useState({});
  const [purchaseTrack, setPurchaseTrack] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState('MTN Mobile Money');
  const [paymentPhone, setPaymentPhone] = useState('');
  const [paymentReference, setPaymentReference] = useState('');
  const [paymentSubmitting, setPaymentSubmitting] = useState(false);
  const [adminPayments, setAdminPayments] = useState([]);
  const [adminPaymentsLoading, setAdminPaymentsLoading] = useState(false);
  const [adminPaymentsError, setAdminPaymentsError] = useState('');
  const [paymentReviewBusyId, setPaymentReviewBusyId] = useState('');
  const [adminApplications, setAdminApplications] = useState([]);
  const [adminApplicationsLoading, setAdminApplicationsLoading] = useState(false);
  const [adminApplicationsError, setAdminApplicationsError] = useState('');
  const [applicationReviewBusyId, setApplicationReviewBusyId] = useState('');
  const [weeklyPlays, setWeeklyPlays] = useState([]);
  const [notificationEnabled, setNotificationEnabled] = useState(() => window.localStorage.getItem('soniq-notifications') === 'yes');
  const [referralCount, setReferralCount] = useState(0);
  const [publicArtists, setPublicArtists] = useState([]);
  const [followedArtistIds, setFollowedArtistIds] = useState([]);
  const [artistDirectoryLoading, setArtistDirectoryLoading] = useState(false);
  const [followBusyId, setFollowBusyId] = useState('');
  const [artistSearch, setArtistSearch] = useState('');
  const [artistBio, setArtistBio] = useState('');
  const [artistAvatarFile, setArtistAvatarFile] = useState(null);
  const [artistBannerFile, setArtistBannerFile] = useState(null);
  const [artistProfileSaving, setArtistProfileSaving] = useState(false);
  const [artistProfileLoaded, setArtistProfileLoaded] = useState(false);



  useEffect(() => {
    if (window.localStorage.getItem('soniq-install-prompt-dismissed') === 'yes') return;
    const timer = window.setTimeout(() => setInstallPromptOpen(true), 1800);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!supabase) return;
    const confirmationHash = window.location.hash;
    if (confirmationHash.includes('type=signup') && confirmationHash.includes('access_token=')) {
      window.history.replaceState(null, document.title, window.location.pathname + window.location.search);
      setNotice('Email confirmed. Your account is ready. Sign in when you want to use it.');
    }
    supabase.auth.getSession().then(({ data }) => setUser(data.session?.user ?? null));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => setUser(session?.user ?? null));
    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function loadArtistAccess() {
      if (!supabase || !user) {
        setArtistRole('listener'); setApplicationStatus(''); setArtistStatusLoading(false); return;
      }
      setArtistStatusLoading(true);
      const [{ data: profile, error: profileError }, { data: applications, error: appError }] = await Promise.all([
        supabase.from('profiles').select('role').eq('id', user.id).maybeSingle(),
        supabase.from('artist_applications').select('status').eq('user_id', user.id).order('created_at', { ascending: false }).limit(1)
      ]);
      if (!cancelled) {
        if (profileError) showDemo(profileError.message); else setArtistRole(profile?.role || 'listener');
        if (appError) showDemo(appError.message); else setApplicationStatus(applications?.[0]?.status || '');
        setArtistStatusLoading(false);
      }
    }
    loadArtistAccess();
    return () => { cancelled = true; };
  }, [user]);

  useEffect(() => {
    let cancelled = false;
    async function loadArtistTracks() {
      if (!supabase || !user || artistRole !== 'artist') {
        setArtistTracks([]);
        setArtistTracksLoading(false);
        return;
      }
      setArtistTracksLoading(true);
      setArtistTracksError('');
      const { data, error } = await supabase
        .from('tracks')
        .select('id, title, genre, price_ugx, status, created_at')
        .eq('artist_id', user.id)
        .order('created_at', { ascending: false });
      if (!cancelled) {
        if (error) setArtistTracksError(error.message);
        else setArtistTracks(data || []);
        setArtistTracksLoading(false);
      }
    }
    loadArtistTracks();
    return () => { cancelled = true; };
  }, [user, artistRole, trackListVersion]);


  useEffect(() => {
    let cancelled = false;
    async function loadArtistDashboard() {
      if (!supabase || !user || artistRole !== 'artist') {
        setArtistDashboard({ followers: 0, totalPlays: 0, weeklyPlays: 0, topSongs: [] });
        setArtistDashboardLoading(false);
        return;
      }
      setArtistDashboardLoading(true);
      setArtistDashboardError('');
      const trackIds = artistTracks.map(track => track.id);
      try {
        const followersPromise = supabase.from('artist_public_profiles')
          .select('follower_count').eq('id', user.id).maybeSingle();
        if (trackIds.length === 0) {
          const { data: followerProfile, error } = await followersPromise;
          if (error) throw error;
          if (!cancelled) setArtistDashboard({ followers: followerProfile?.follower_count || 0, totalPlays: 0, weeklyPlays: 0, topSongs: [] });
        } else {
          const since = new Date();
          since.setDate(since.getDate() - 7);
          const [followersResult, totalResult, playsResult] = await Promise.all([
            followersPromise,
            supabase.from('track_plays').select('track_id', { count: 'exact', head: true }).in('track_id', trackIds),
            supabase.from('track_plays').select('track_id, played_at').in('track_id', trackIds)
              .order('played_at', { ascending: false }).limit(10000)
          ]);
          if (followersResult.error) throw followersResult.error;
          if (totalResult.error) throw totalResult.error;
          if (playsResult.error) throw playsResult.error;
          const counts = new Map();
          let weekly = 0;
          (playsResult.data || []).forEach(play => {
            counts.set(play.track_id, (counts.get(play.track_id) || 0) + 1);
            if (new Date(play.played_at) >= since) weekly += 1;
          });
          const topSongs = artistTracks.map(track => ({
            id: track.id, title: track.title, plays: counts.get(track.id) || 0
          })).sort((a, b) => b.plays - a.plays).slice(0, 5);
          if (!cancelled) setArtistDashboard({
            followers: followersResult.data?.follower_count || 0,
            totalPlays: totalResult.count || 0,
            weeklyPlays: weekly,
            topSongs
          });
        }
      } catch (err) {
        if (!cancelled) setArtistDashboardError(err.message || 'Could not load artist statistics.');
      } finally {
        if (!cancelled) setArtistDashboardLoading(false);
      }
    }
    loadArtistDashboard();
    return () => { cancelled = true; };
  }, [user, artistRole, artistTracks]);

  async function submitTrack(e) {
    e.preventDefault();
    if (!supabase || !user || artistRole !== 'artist') return;
    const form = e.currentTarget;
    const selectedAudio = audioInputRef.current?.files?.[0] || form.elements.namedItem('audio')?.files?.[0] || audioFile;
    const selectedCover = form.elements.namedItem('cover')?.files?.[0] || coverFile;
    if (!selectedAudio || !selectedCover) { showDemo('Choose both an audio file and cover artwork.'); return; }
    if (!rightsConfirmed) { showDemo('Confirm that you own or have permission to distribute this music.'); return; }
    if (selectedAudio.size > 50 * 1024 * 1024 || selectedCover.size > 5 * 1024 * 1024) { showDemo('Audio must be 50 MB or less and cover artwork 5 MB or less.'); return; }
    setUploadBusy(true);
    try {
      const safeAudioName = selectedAudio.name.replace(/[^a-zA-Z0-9._-]/g, '-');
      const safeCoverName = selectedCover.name.replace(/[^a-zA-Z0-9._-]/g, '-');
      const audioPath = `${user.id}/${Date.now()}-${safeAudioName}`;
      const coverPath = `${user.id}/${Date.now()}-${safeCoverName}`;
      const { error: audioError } = await supabase.storage.from('soniq-audio').upload(audioPath, selectedAudio, { contentType: selectedAudio.type || 'audio/mpeg', upsert: false });
      if (audioError) throw audioError;
      const { error: coverError } = await supabase.storage.from('soniq-covers').upload(coverPath, selectedCover, { contentType: selectedCover.type, upsert: false });
      if (coverError) throw coverError;
      const { error: trackError } = await supabase.from('tracks').insert({
        artist_id: user.id, title: uploadTitle.trim(), genre: uploadGenre,
        description: uploadDescription.trim(), audio_path: audioPath, cover_path: coverPath,
        price_ugx: Math.max(0, Math.round(Number(uploadPrice) || 0)),
        status: 'pending', rights_confirmed: true
      });
      if (trackError) throw trackError;
      showDemo('Your song has been uploaded and submitted for review.');
      setTrackListVersion(version => version + 1);
      setUploadTitle(''); setUploadDescription(''); setUploadPrice('1000');
      setAudioFile(null); setCoverFile(null); setRightsConfirmed(false); e.target.reset();
    } catch (err) { showDemo(err.message || 'Upload failed. Please try again.'); }
    finally { setUploadBusy(false); }
  }

  useEffect(() => {
    let cancelled = false;
    async function loadAdminTracks() {
      if (!supabase || !user || artistRole !== 'admin' || active !== 'Admin') return;
      setAdminTracksLoading(true);
      setAdminTracksError('');
      const { data, error } = await supabase
        .from('tracks')
        .select('id, title, genre, description, price_ugx, status, created_at, review_note, artist_id, audio_path, profiles(display_name,email)')
        .order('created_at', { ascending: false });
      if (!cancelled) {
        if (error) setAdminTracksError(error.message);
        else setAdminTracks(data || []);
        setAdminTracksLoading(false);
      }
    }
    loadAdminTracks();
    return () => { cancelled = true; };
  }, [user, artistRole, active]);

  useEffect(() => {
    let cancelled = false;
    async function loadAdminApplications() {
      if (!supabase || !user || artistRole !== 'admin' || active !== 'Admin') return;
      setAdminApplicationsLoading(true);
      setAdminApplicationsError('');
      const { data, error } = await supabase
        .from('artist_applications')
        .select('id, user_id, stage_name, contact_email, bio, status, created_at')
        .order('created_at', { ascending: false });
      if (!cancelled) {
        if (error) setAdminApplicationsError(error.message);
        else setAdminApplications(data || []);
        setAdminApplicationsLoading(false);
      }
    }
    loadAdminApplications();
    return () => { cancelled = true; };
  }, [user, artistRole, active]);

  async function submitSongPayment(e) {
    e.preventDefault();
    if (!supabase || !user || !purchaseTrack) return;
    const phone = paymentPhone.trim().replace(/\s+/g, '');
    const reference = paymentReference.trim().toUpperCase();
    if (!isValidUgandanMobileNumber(phone)) { showDemo('Enter a valid Ugandan MTN number.'); return; }
    if (reference.length < 6 || reference.length > 64) { showDemo('Enter the transaction ID from your MTN confirmation message.'); return; }
    setPaymentSubmitting(true);
    try {
      const { error } = await supabase.from('purchases').insert({
        buyer_id: user.id, track_id: purchaseTrack.id,
        amount_ugx: Number(purchaseTrack.price_ugx || 0),
        payment_provider: 'MTN Mobile Money', provider_reference: reference,
        payer_phone: phone, payment_status: 'pending'
      });
      if (error) {
        if (error.code === '23505') throw new Error('That MTN transaction ID has already been submitted.');
        throw error;
      }
      setPurchaseTrack(null); setPaymentPhone(''); setPaymentReference('');
      showDemo('Payment submitted for verification. Your song will unlock after approval.');
    } catch (err) { showDemo(err.message || 'Could not submit payment. Please try again.'); }
    finally { setPaymentSubmitting(false); }
  }

  async function reviewPayment(purchase, status) {
    if (!supabase || artistRole !== 'admin') return;
    setPaymentReviewBusyId(purchase.id);
    try {
      const { error } = await supabase.from('purchases').update({ payment_status: status })
        .eq('id', purchase.id).eq('payment_status', 'pending');
      if (error) throw error;
      setAdminPayments(items => items.map(item => item.id === purchase.id ? { ...item, payment_status: status } : item));
      showDemo(status === 'paid' ? 'Payment approved. The song download is now unlocked.' : 'Payment rejected.');
    } catch (err) { showDemo(err.message || 'Could not update payment.'); }
    finally { setPaymentReviewBusyId(''); }
  }

  useEffect(() => {
    let cancelled = false;
    async function loadAdminPayments() {
      if (!supabase || !user || artistRole !== 'admin' || active !== 'Admin') return;
      setAdminPaymentsLoading(true); setAdminPaymentsError('');
      const { data, error } = await supabase.from('purchases')
        .select('id, buyer_id, track_id, amount_ugx, payment_provider, provider_reference, payer_phone, payment_status, created_at, profiles(display_name,email), tracks(title)')
        .order('created_at', { ascending: false });
      if (!cancelled) {
        if (error) setAdminPaymentsError(error.message);
        else setAdminPayments(data || []);
        setAdminPaymentsLoading(false);
      }
    }
    loadAdminPayments();
    return () => { cancelled = true; };
  }, [user, artistRole, active]);

  async function reviewArtistApplication(application, status) {
    if (!supabase || artistRole !== 'admin') return;
    setApplicationReviewBusyId(application.id);
    try {
      if (status === 'approved') {
        const { error: profileError } = await supabase.from('profiles')
          .update({ role: 'artist', updated_at: new Date().toISOString() })
          .eq('id', application.user_id);
        if (profileError) throw profileError;
      }
      const { error } = await supabase.from('artist_applications')
        .update({ status })
        .eq('id', application.id);
      if (error) throw error;
      setAdminApplications(items => items.map(item => item.id === application.id ? { ...item, status } : item));
      showDemo(status === 'approved' ? 'Artist approved. Upload access has been granted.' : 'Artist application rejected.');
    } catch (err) {
      showDemo(err.message || 'Could not update the artist application.');
    } finally {
      setApplicationReviewBusyId('');
    }
  }

  function beginPurchase(track) {
    if (!user) { openAuth('login'); return; }
    setPaymentMethod('MTN Mobile Money');
    setPaymentPhone(''); setPaymentReference('');
    setPurchaseTrack(track);
  }

  async function requestListenerAudio(track, action) {
    if (!supabase) { showDemo('SONIQ is not connected. Please try again later.'); return; }
    const busyKey = `${action}:${track.id}`;
    setAudioActionBusy(busyKey);
    try {
      const { data, error } = await supabase.functions.invoke('soniq-audio', {
        body: { track_id: track.id, action }
      });
      if (error) throw error;
      if (!data?.signedUrl) throw new Error(data?.error || 'Could not create a secure audio link.');
      if (action === 'play') {
        const playRow = { track_id: track.id, user_id: user?.id || null };
        const { error: playError } = await supabase.from('track_plays').insert(playRow);
        if (playError) showDemo('Play tracking error: ' + playError.message);
        else setWeeklyPlays(current => [{ ...playRow, played_at: new Date().toISOString() }, ...current]);
        setListenerAudio(current => ({ ...current, [track.id]: data.signedUrl }));
        setActivePlayerTrack(track);
        setPlayerMinimized(false);
      } else {
        setDownloadLinks(current => ({ ...current, [track.id]: data.signedUrl }));
        showDemo(track.price_ugx > 0 ? 'Purchase verified. Your download is ready.' : 'Your free download is ready.');
      }
    } catch (err) {
      showDemo(err.message || 'Could not access this song. Please try again.');
    } finally {
      setAudioActionBusy('');
    }
  }

  function playAdjacentTrack(direction) {
    if (!activePlayerTrack || publishedTracks.length < 2 || audioActionBusy) return;
    const currentIndex = publishedTracks.findIndex(track => track.id === activePlayerTrack.id);
    if (currentIndex < 0) return;
    const nextIndex = (currentIndex + direction + publishedTracks.length) % publishedTracks.length;
    requestListenerAudio(publishedTracks[nextIndex], 'play');
  }

  function handlePlayerTouchStart(event) {
    if (event.target.closest('button, audio')) {
      playerTouchStart.current = null;
      return;
    }
    const touch = event.touches?.[0];
    if (touch) playerTouchStart.current = { x: touch.clientX, y: touch.clientY };
  }

  function handlePlayerTouchEnd(event) {
    const start = playerTouchStart.current;
    playerTouchStart.current = null;
    const touch = event.changedTouches?.[0];
    if (!start || !touch || !activePlayerTrack || audioActionBusy) return;
    const deltaX = touch.clientX - start.x;
    const deltaY = touch.clientY - start.y;
    if (Math.abs(deltaX) < 45 || Math.abs(deltaX) < Math.abs(deltaY) * 1.15) return;
    // Left swipe = previous; right swipe = next.
    playAdjacentTrack(deltaX < 0 ? -1 : 1);
  }

  function handleExclusiveAudioPlay(event) {
    const currentAudio = event.currentTarget;
    document.querySelectorAll('audio').forEach(audio => {
      if (audio !== currentAudio) audio.pause();
    });
  }

  async function playAdminTrack(track) {
    if (!supabase || !track.audio_path) return;
    const { data, error } = await supabase.storage.from('soniq-audio').createSignedUrl(track.audio_path, 60 * 10);
    if (error) { showDemo(error.message); return; }
    setAdminAudioUrls(current => ({ ...current, [track.id]: data.signedUrl }));
  }

  async function reviewTrack(track, status) {
    if (!supabase || artistRole !== 'admin') return;
    const note = (reviewNotes[track.id] || '').trim();
    if (status === 'rejected' && !note) {
      showDemo('Add a short reason before rejecting this song.');
      return;
    }
    setReviewBusyId(track.id);
    const { error } = await supabase.from('tracks')
      .update({ status, review_note: note || null, updated_at: new Date().toISOString() })
      .eq('id', track.id);
    if (error) showDemo(error.message);
    else {
      setAdminTracks(items => items.map(item => item.id === track.id ? { ...item, status, review_note: note || null } : item));
      showDemo(status === 'published' ? 'Song approved and published.' : 'Song rejected and the reason saved.');
    }
    setReviewBusyId('');
  }

  useEffect(() => {
    let cancelled = false;
    async function loadPublishedTracks() {
      if (!supabase) { setPublishedTracksLoading(false); setPublishedTracksError('Music catalogue is not connected.'); return; }
      setPublishedTracksLoading(true);
      setPublishedTracksError('');
      const { data, error } = await supabase
        .from('tracks')
        .select('id, title, genre, description, price_ugx, created_at, cover_path, duration_seconds, artist_id, profiles(display_name)')
        .eq('status', 'published')
        .order('created_at', { ascending: false });
      if (cancelled) return;
      if (error) setPublishedTracksError(error.message);
      else setPublishedTracks((data || []).map(track => ({
        ...track,
        artist: track.profiles?.display_name || 'Independent artist',
        color: 'blue',
        mood: 'Published',
        duration: track.duration_seconds ? `${Math.floor(track.duration_seconds / 60)}:${String(track.duration_seconds % 60).padStart(2, '0')}` : '',
        coverUrl: track.cover_path ? supabase.storage.from('soniq-covers').getPublicUrl(track.cover_path).data.publicUrl : ''
      })));
      setPublishedTracksLoading(false);
    }
    loadPublishedTracks();
    return () => { cancelled = true; };
  }, [trackListVersion]);

  useEffect(() => {
    let cancelled = false;
    async function loadGrowthData() {
      if (!supabase) return;
      const since = new Date(); since.setDate(since.getDate() - 7);
      const { data, error } = await supabase.from('track_plays')
        .select('track_id, user_id, played_at')
        .gte('played_at', since.toISOString())
        .order('played_at', { ascending: false })
        .limit(5000);
      if (!cancelled && error) showDemo('Could not load weekly plays: ' + error.message);
      if (!cancelled && !error) setWeeklyPlays(data || []);
      if (user) {
        const { count } = await supabase.from('referral_events').select('id', { count: 'exact', head: true }).eq('referrer_id', user.id);
        if (!cancelled) setReferralCount(count || 0);
        const referralId = new URLSearchParams(window.location.search).get('ref');
        if (referralId && referralId !== user.id && window.localStorage.getItem('soniq-referral-recorded') !== referralId) {
          const { error: referralError } = await supabase.from('referral_events').insert({ referrer_id: referralId, referred_user_id: user.id });
          if (!cancelled && !referralError) {
            window.localStorage.setItem('soniq-referral-recorded', referralId);
            const { count: updatedCount } = await supabase.from('referral_events').select('id', { count: 'exact', head: true }).eq('referrer_id', user.id);
            if (!cancelled) setReferralCount(updatedCount || 0);
          }
        }
      }
    }
    loadGrowthData();
    return () => { cancelled = true; };
  }, [user, trackListVersion]);

  const weeklyTrackCounts = useMemo(() => {
    const counts = new Map();
    weeklyPlays.forEach(play => counts.set(play.track_id, (counts.get(play.track_id) || 0) + 1));
    return publishedTracks.map(track => ({ ...track, weeklyPlays: counts.get(track.id) || 0 }))
      .sort((a, b) => b.weeklyPlays - a.weeklyPlays);
  }, [publishedTracks, weeklyPlays]);
  const weeklyArtistCounts = useMemo(() => {
    const counts = new Map();
    weeklyTrackCounts.forEach(track => counts.set(track.artist, (counts.get(track.artist) || 0) + track.weeklyPlays));
    return [...counts.entries()].map(([artist, plays]) => ({ artist, plays })).sort((a, b) => b.plays - a.plays).slice(0, 10);
  }, [weeklyTrackCounts]);

  useEffect(() => {
    let cancelled = false;
    async function loadArtistDirectory() {
      if (!supabase) return;
      setArtistDirectoryLoading(true);
      const [{ data, error }, followsResult] = await Promise.all([
        supabase.from('artist_public_profiles').select('id, display_name, follower_count, bio, avatar_url, cover_url').order('follower_count', { ascending: false }),
        user ? supabase.from('artist_follows').select('artist_id').eq('follower_id', user.id) : Promise.resolve({ data: [], error: null })
      ]);
      if (cancelled) return;
      if (error) showDemo('Could not load artist profiles: ' + error.message);
      else setPublicArtists(data || []);
      if (followsResult.error) showDemo('Could not load your followed artists: ' + followsResult.error.message);
      else setFollowedArtistIds((followsResult.data || []).map(row => row.artist_id));
      setArtistDirectoryLoading(false);
    }
    loadArtistDirectory();
    return () => { cancelled = true; };
  }, [user]);

  useEffect(() => {
    let cancelled = false;
    async function loadMyArtistBio() {
      if (!supabase || !user || artistRole !== 'artist') { setArtistProfileLoaded(false); return; }
      const { data, error } = await supabase.from('artist_profile_details').select('bio').eq('artist_id', user.id).maybeSingle();
      if (cancelled) return;
      if (error) showDemo('Could not load your artist bio: ' + error.message);
      else setArtistBio(data?.bio || '');
      setArtistProfileLoaded(true);
    }
    loadMyArtistBio();
    return () => { cancelled = true; };
  }, [user, artistRole]);

  async function saveArtistProfile(event) {
    event.preventDefault();
    if (!supabase || !user || artistProfileSaving) return;
    setArtistProfileSaving(true);
    try {
      const updates = { artist_id: user.id, bio: artistBio.trim(), updated_at: new Date().toISOString() };
      for (const [file, key] of [[artistAvatarFile, 'avatar'], [artistBannerFile, 'banner']]) {
        if (!file) continue;
        if (!['image/jpeg','image/png','image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024) throw new Error('Choose JPG, PNG or WebP images under 5 MB.');
        const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
        const path = user.id + '/' + key + '-' + Date.now() + '.' + ext;
        const { error: uploadError } = await supabase.storage.from('soniq-artist-profiles').upload(path, file, { contentType: file.type, upsert: false });
        if (uploadError) throw uploadError;
        updates[key + '_url'] = supabase.storage.from('soniq-artist-profiles').getPublicUrl(path).data.publicUrl;
      }
      const { error } = await supabase.from('artist_profile_details').upsert(updates, { onConflict: 'artist_id' });
      if (error) throw error;
      setPublicArtists(items => items.map(item => item.id === user.id ? { ...item, bio: updates.bio, avatar_url: updates.avatar_url || item.avatar_url, cover_url: updates.banner_url || item.cover_url } : item));
      setArtistAvatarFile(null); setArtistBannerFile(null);
      showDemo('Your artist profile has been saved!');
    } catch (error) { showDemo(error.message || 'Could not save your artist profile.'); }
    finally { setArtistProfileSaving(false); }
  }

  async function toggleArtistFollow(artist) {
    if (!user) { openAuth('login'); return; }
    if (user.id === artist.id) { showDemo("You can't follow your own artist profile."); return; }
    if (!supabase || followBusyId) return;
    const isFollowing = followedArtistIds.includes(artist.id);
    setFollowBusyId(artist.id);
    try {
      if (isFollowing) {
        const { error } = await supabase.from('artist_follows').delete().eq('artist_id', artist.id).eq('follower_id', user.id);
        if (error) throw error;
        setFollowedArtistIds(ids => ids.filter(id => id !== artist.id));
        setPublicArtists(items => items.map(item => item.id === artist.id ? { ...item, follower_count: Math.max(0, item.follower_count - 1) } : item));
        showDemo('You unfollowed ' + artist.display_name + '.');
      } else {
        const { error } = await supabase.from('artist_follows').insert({ follower_id: user.id, artist_id: artist.id });
        if (error) {
          if (error.code === '23505') throw new Error('You already follow this artist.');
          throw error;
        }
        setFollowedArtistIds(ids => [...ids, artist.id]);
        setPublicArtists(items => items.map(item => item.id === artist.id ? { ...item, follower_count: item.follower_count + 1 } : item));
        showDemo('You are now following ' + artist.display_name + '!');
      }
    } catch (err) {
      showDemo(err.message || 'Could not update your follow. Please try again.');
    } finally {
      setFollowBusyId('');
    }
  }

  async function shareTrack(track) {
    const url = `${window.location.origin}/?song=${encodeURIComponent(track.id)}`;
    const shareData = { title: `${track.title} - SONIQ`, text: `Listen to ${track.title} by ${track.artist} on SONIQ.`, url };
    try {
      if (navigator.share) await navigator.share(shareData);
      else { await navigator.clipboard.writeText(url); showDemo('Song link copied. Share it with your friends!'); }
    } catch (error) {
      if (error.name !== 'AbortError') showDemo('Could not share this song. Please try again.');
    }
  }

  async function shareArtist(artist) {
    const url = `${window.location.origin}/?artist=${encodeURIComponent(artist.id)}`;
    try {
      if (navigator.share) await navigator.share({ title: `${artist.display_name} on SONIQ`, text: `Discover ${artist.display_name} on SONIQ. Follow their music and new releases.`, url });
      else { await navigator.clipboard.writeText(url); showDemo(` ${artist.display_name}'s profile link has been copied.`.trim()); }
    } catch (error) {
      if (error.name !== 'AbortError') showDemo('Could not share this artist profile. Please try again.');
    }
  }

  async function shareReferral() {
    if (!user) { openAuth('login'); return; }
    const url = `${window.location.origin}/?ref=${encodeURIComponent(user.id)}`;
    try {
      if (navigator.share) await navigator.share({ title: 'Join me on SONIQ', text: 'Discover and share independent music on SONIQ.', url });
      else { await navigator.clipboard.writeText(url); showDemo('Your invite link has been copied.'); }
    } catch (error) {
      if (error.name !== 'AbortError') showDemo('Could not share your invite link.');
    }
  }

  async function enableMusicNotifications() {
    if (!('Notification' in window)) { showDemo('This browser does not support notifications.'); return; }
    const permission = await Notification.requestPermission();
    if (permission !== 'granted') { showDemo('Notifications were not enabled. Check your browser permissions.'); return; }
    window.localStorage.setItem('soniq-notifications', 'yes');
    setNotificationEnabled(true);
    new Notification('SONIQ notifications enabled', { body: 'We will let you know about new music while SONIQ is open.' });
  }

  useEffect(() => {
    if (!notificationEnabled || !user || !('Notification' in window) || Notification.permission !== 'granted' || !supabase) return;
    let lastCheck = new Date().toISOString();
    let cancelled = false;
    const checkFollowedArtistReleases = async () => {
      const checkedAt = new Date().toISOString();
      const { data: releases, error: releaseError } = await supabase
        .from('tracks')
        .select('id, title, artist_id, created_at')
        .eq('status', 'published')
        .gt('created_at', lastCheck)
        .order('created_at', { ascending: true });
      if (cancelled) return;
      lastCheck = checkedAt;
      if (releaseError || !releases?.length) return;
      const artistIds = [...new Set(releases.map(track => track.artist_id).filter(Boolean))];
      if (!artistIds.length) return;
      const { data: follows, error: followsError } = await supabase
        .from('artist_follows')
        .select('artist_id')
        .eq('follower_id', user.id)
        .in('artist_id', artistIds);
      if (cancelled || followsError || !follows?.length) return;
      const followedIds = new Set(follows.map(row => row.artist_id));
      releases.filter(track => followedIds.has(track.artist_id)).forEach(track => {
        if (!cancelled) new Notification('New release from an artist you follow', {
          body: track.title,
          tag: `soniq-release-${track.id}`
        });
      });
    };
    checkFollowedArtistReleases();
    const timer = window.setInterval(checkFollowedArtistReleases, 60000);
    return () => { cancelled = true; window.clearInterval(timer); };
  }, [notificationEnabled, user]);

  const filtered = useMemo(() => publishedTracks.filter(t => {
    const matchesGenre = genre === 'All music' || t.genre === genre;
    const q = search.trim().toLowerCase();
    return matchesGenre && (!q || `${t.title} ${t.artist} ${t.genre || ''}`.toLowerCase().includes(q));
  }), [publishedTracks, genre, search]);
  const availableGenres = useMemo(() => ['All music', ...new Set(publishedTracks.map(t => t.genre).filter(Boolean))], [publishedTracks]);
  const discoverableArtists = useMemo(() => {
    const query = artistSearch.trim().toLowerCase();
    return [...publicArtists]
      .filter(artist => !query || (artist.display_name || '').toLowerCase().includes(query))
      .sort((a, b) => (b.follower_count || 0) - (a.follower_count || 0));
  }, [publicArtists, artistSearch]);
  const recommendedArtists = useMemo(() => discoverableArtists.filter(artist => artist.id !== user?.id && !followedArtistIds.includes(artist.id)).slice(0, 5), [discoverableArtists, followedArtistIds, user]);
  const weeklyArtistSpotlight = useMemo(() => {
    const leader = weeklyArtistCounts.find(item => item.plays > 0);
    if (!leader) return null;
    const artist = publicArtists.find(item => (item.display_name || '').trim().toLowerCase() === leader.artist.trim().toLowerCase());
    return artist ? { ...artist, weeklyPlays: leader.plays } : null;
  }, [weeklyArtistCounts, publicArtists]);

  function showDemo(message) { setNotice(message); window.setTimeout(() => setNotice(''), 4200); }
  function nav(name) { setActive(name); setMenuOpen(false); setNotice(''); }
  function openAuth(mode = 'signup', type = 'listener') {
    setAuthMode(mode); setAccountType(type); setAuthError(''); setPassword(''); setShowPassword(false); setAuthOpen(true);
  }

  async function submitAuth(e) {
    e.preventDefault();
    if (!supabase) { setAuthError('SONIQ is not connected to Supabase yet. Please try again later.'); return; }
    setBusy(true); setAuthError('');
    try {
      if (authMode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email: authEmail.trim(),
          password,
          options: {
            data: { display_name: displayName.trim(), signup_type: accountType },
            emailRedirectTo: `${window.location.origin}/`
          }
        });
        if (error) throw error;
        if (data.session) {
          setUser(data.user);
          setAuthOpen(false);
          setActive(accountType === 'artist' ? 'Artists' : 'Home');
          showDemo(accountType === 'artist' ? 'Your account is ready. Complete your artist application for review.' : 'Your SONIQ listener account has been created. Welcome!');
        } else {
          setAuthOpen(false);
          if (accountType === 'artist') setActive('Artists');
          showDemo('Check your email and tap the confirmation link to activate your SONIQ account.');
        }
      } else if (authMode === 'login') {
        const { data, error } = await supabase.auth.signInWithPassword({ email: authEmail.trim(), password });
        if (error) throw error;
        setUser(data.user); setAuthOpen(false); showDemo('You are now signed in to SONIQ.');
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(authEmail.trim(), {
          redirectTo: window.location.origin
        });
        if (error) throw error;
        setAuthOpen(false); showDemo('Password reset instructions have been sent to your email.');
      }
    } catch (err) {
      setAuthError(err.message || 'Something went wrong. Please try again.');
    } finally { setBusy(false); }
  }

  async function signOut() {
    if (!supabase) return;
    const { error } = await supabase.auth.signOut();
    if (error) showDemo(error.message);
    else { setUser(null); showDemo('You have signed out.'); }
  }

  return <div className="app-shell">
    <header className="topbar">
      <button className="brand" onClick={() => nav('Home')} aria-label="SONIQ home"><span className="brand-symbol">S</span><span>SONIQ<span className="brand-dot">.</span></span></button>
      <nav className={`nav-links ${menuOpen ? 'nav-open' : ''}`}>
        {['Home', 'Discover', 'Artists', 'Downloads', 'Premium', ...(user && artistRole === 'admin' ? ['Admin'] : [])].map(n => <button key={n} className={active === n ? 'nav-link active' : 'nav-link'} onClick={() => nav(n)}>{n}</button>)}
      </nav>
      <div className="top-actions">
        {user ? <><span className="user-label">{user.email}</span><button className="outline-button signout" onClick={signOut}>Sign out</button></> : <><button className="outline-button signin" onClick={() => openAuth('login')}>Sign in</button><button className="primary-button" onClick={() => openAuth('signup')}>Sign up</button></>}
        <button className="menu-button" onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle menu">☰</button>
      </div>
    </header>
    <input ref={audioInputRef} type="file" id="soniq-audio-file" name="audio" form="soniq-upload-form" accept=".mp3,audio/mpeg" tabIndex={-1} style={{position:'absolute',width:'1px',height:'1px',opacity:0,pointerEvents:'none'}} onChange={e => { const file = e.currentTarget.files?.[0] || null; setAudioFile(file); setAudioDebug(file ? `SELECTED: ${file.name} (${file.size} bytes)` : 'No file selected.'); }} />
    <main>
      {(active === 'Home' || active === 'Discover') ? <>
        <section className="hero"><div className="hero-copy"><div className="eyebrow"><span className="pulse" /> THE SOUND OF WHAT'S NEXT</div><h1>Find your next<br/><em>favourite sound.</em></h1><p>Discover independent music, meet the artists behind it, and take the songs you love with you.</p><div className="hero-actions"><button className="primary-button" onClick={() => nav('Discover')}>Explore music <span>↗</span></button><button className="text-button" onClick={() => nav('Artists')}>I'm an artist <span>→</span></button></div><div className="hero-foot"><span>✳ Independent voices</span><span>✳ Fresh discoveries</span><span>✳ Made for Africa</span></div></div><div className="hero-art-wrap"><div className="hero-glow" /><div className="hero-record"><div className="record-center">S<span>ONIQ</span></div></div><div className="floating-card card-top"><span className="mini-dot" /> FRESH RELEASES <b>+</b></div><div className="floating-card card-bottom"><span className="equalizer">▂ ▅ ▃ ▇ ▄</span><span><b>New sounds.</b><small>Every week.</small></span></div></div></section>
        <section className="content-section" id="discover"><div className="section-heading"><div><div className="eyebrow">YOUR DAILY SOUNDTRACK</div><h2>{active === 'Discover' ? 'Explore the music' : 'Fresh on SONIQ'}</h2></div><button className="subtle-link" onClick={() => nav('Discover')}>View all <span>→</span></button></div>
          <div className="toolbar"><div className="genre-list">{availableGenres.map(g => <button key={g} onClick={() => setGenre(g)} className={genre === g ? 'chip selected' : 'chip'}>{g}</button>)}</div><label className="searchbox"><span>⌕</span><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search songs or artists"/></label></div>
          <section className="growth-panel">
            <div className="growth-panel-heading"><div><div className="eyebrow">THE COMMUNITY SOUND</div><h2>This week's charts</h2><p>Ranked by real plays over the last seven days.</p></div><div style={{display:"flex",gap:"8px",flexWrap:"wrap"}}><button type="button" className="outline-button" onClick={() => setTrackListVersion(version => version + 1)}>Refresh charts ↻</button><button type="button" className="outline-button" onClick={enableMusicNotifications}>{notificationEnabled ? 'Notifications enabled ✓' : 'Get new music alerts'}</button></div></div>
            <div className="growth-columns">
              <div><h3>🔥 Weekly top 10 songs</h3>{weeklyTrackCounts.slice(0,10).map((track,index) => <div className="growth-rank" key={track.id}><b>{index+1}</b><span>{track.title}<small>{track.artist}</small></span><strong>{track.weeklyPlays} plays</strong></div>)}{weeklyTrackCounts.length===0 && <p className="form-help">Plays will appear here as listeners enjoy music.</p>}</div>
              <div><h3>🎤 Top artists</h3>{weeklyArtistCounts.map((item,index) => <div className="growth-rank" key={item.artist}><b>{index+1}</b><span>{item.artist}<small>Weekly audience</small></span><strong>{item.plays} plays</strong></div>)}{weeklyArtistCounts.length===0 && <p className="form-help">Artist rankings are coming as plays are recorded.</p>}</div>
            </div>
            <div className="growth-invite"><div><h3>Bring your friends to SONIQ</h3><p>Your invite link helps grow the community. Successful sign-ups are counted here.</p><small>{referralCount} invited listener{referralCount===1?'':'s'} joined</small></div><button type="button" className="primary-button" onClick={shareReferral}>Invite friends ↗</button></div>
          </section>
          <div className="track-grid">{publishedTracksLoading ? <div className="empty-state">Loading published music…</div> : publishedTracksError ? <div className="empty-state">Could not load music: {publishedTracksError}</div> : filtered.map(t => <article className="track-card" key={t.id}><div className="cover-wrap"><Artwork track={t}/><span className="track-tag">{t.mood}</span>{weeklyTrackCounts.findIndex(track => track.id === t.id) < 3 && (weeklyTrackCounts.find(track => track.id === t.id)?.weeklyPlays || 0) > 0 && <span style={{position:"absolute",top:"12px",left:"12px",zIndex:2,background:"#f59e0b",color:"#111",fontSize:"10px",fontWeight:800,padding:"5px 8px",borderRadius:"999px",letterSpacing:"0.5px"}}>TRENDING</span>}<button className="play-button" onClick={() => listenerAudio[t.id] ? setActivePlayerTrack(t) : requestListenerAudio(t, 'play')} disabled={audioActionBusy === `play:${t.id}`} aria-label={`Play ${t.title}`}>{audioActionBusy === `play:${t.id}` ? '…' : '▶'}</button></div><div className="track-info"><div><h3>{t.title}</h3><p>{t.artist}</p></div><button className="more-button" onClick={() => showDemo(Number(t.price_ugx || 0) === 0 ? 'Free download' : `Download price: UGX ${Number(t.price_ugx || 0).toLocaleString('en-UG')}`)}>•••</button></div><div className="track-meta"><span>{t.genre || 'Independent'}</span><span>{t.duration}</span></div><div className="track-play-count" aria-label={`${weeklyTrackCounts.find(track => track.id === t.id)?.weeklyPlays || 0} plays this week`}>▶ {weeklyTrackCounts.find(track => track.id === t.id)?.weeklyPlays || 0} plays this week</div><div style={{display:'flex',gap:'8px',flexWrap:'wrap',marginTop:'12px'}}>{Number(t.price_ugx || 0) === 0 ? <button type="button" className="outline-button" onClick={() => requestListenerAudio(t, 'download')} disabled={audioActionBusy === `download:${t.id}`}>{audioActionBusy === `download:${t.id}` ? 'Preparing…' : 'Free download ↓'}</button> : <button type="button" className="primary-button" onClick={() => beginPurchase(t)}>Buy · UGX {Number(t.price_ugx).toLocaleString('en-UG')}</button>}{downloadLinks[t.id] && <a className="outline-button" href={downloadLinks[t.id]} target="_blank" rel="noreferrer">Save song ↓</a>}<button type="button" className="outline-button" onClick={() => shareTrack(t)}>Share ↗</button></div></article>)}{!publishedTracksLoading && !publishedTracksError && filtered.length === 0 && <div className="empty-state">No published songs match that search yet. Try another artist or genre.</div>}</div>
        </section>
        <section className="artist-banner"><div><div className="eyebrow">YOUR MUSIC. YOUR MOMENT.</div><h2>Are you making<br/><em>the next big sound?</em></h2><p>Bring your music to listeners who are ready to discover you.</p><button className="primary-button" onClick={() => nav('Artists')}>Join as an artist <span>↗</span></button></div><div className="banner-stamp">MADE<br/>TO BE<br/><b>HEARD.</b></div></section>
      </> : null}
      {active === 'Artists' && <section className="page-section"><div className="eyebrow">FOR THE CREATORS</div><h1 className="page-title">Your sound<br/><em>deserves a stage.</em></h1><p className="page-intro">SONIQ is building a home for independent Ugandan artists. Applications are reviewed before artist upload access is granted.</p>
        {weeklyArtistSpotlight && <section className="artist-access" style={{margin:'26px 0 8px',padding:'22px',border:'1px solid rgba(251,191,36,.35)',background:'linear-gradient(135deg,rgba(251,191,36,.10),rgba(255,255,255,.025))'}}>
          <div className="eyebrow">✦ SONIQ ARTIST SPOTLIGHT · THIS WEEK</div>
          <div style={{display:'flex',alignItems:'center',gap:'14px',flexWrap:'wrap',marginTop:'12px'}}>
            {weeklyArtistSpotlight.avatar_url ? <img src={weeklyArtistSpotlight.avatar_url} alt={weeklyArtistSpotlight.display_name + ' profile'} style={{width:'64px',height:'64px',borderRadius:'50%',objectFit:'cover',border:'2px solid rgba(255,255,255,.2)'}}/> : <div className="brand-symbol" style={{margin:0,width:'54px',height:'54px',fontSize:'22px'}}>{(weeklyArtistSpotlight.display_name || 'A').trim().charAt(0).toUpperCase()}</div>}
            <div style={{flex:1,minWidth:'150px'}}><h2 style={{margin:'0 0 4px'}}>{weeklyArtistSpotlight.display_name}</h2><p style={{margin:0}}>{weeklyArtistSpotlight.weeklyPlays.toLocaleString('en-UG')} plays this week</p></div>
            <div style={{display:'flex',gap:'8px',flexWrap:'wrap'}}>
              <button type="button" className={followedArtistIds.includes(weeklyArtistSpotlight.id) ? 'outline-button' : 'primary-button'} disabled={followBusyId === weeklyArtistSpotlight.id || user?.id === weeklyArtistSpotlight.id} onClick={() => toggleArtistFollow(weeklyArtistSpotlight)}>{user?.id === weeklyArtistSpotlight.id ? 'Your profile' : followedArtistIds.includes(weeklyArtistSpotlight.id) ? 'Following ✓' : 'Follow artist +'}</button>
              <button type="button" className="outline-button" onClick={() => shareArtist(weeklyArtistSpotlight)}>Share ↗</button>
            </div>
          </div>
        </section>}
        <section className="artist-directory" style={{margin:'28px 0 36px'}}>
          <div className="section-heading"><div><div className="eyebrow">MEET THE CREATORS</div><h2>Discover artists</h2><p className="form-help">Find independent artists, explore popular profiles and follow the sounds you love.</p></div></div>
          <label style={{display:"block",margin:"16px 0"}}><span className="form-help" style={{display:"block",marginBottom:"7px"}}>Search artists</span><input type="search" value={artistSearch} onChange={e => setArtistSearch(e.target.value)} placeholder="Search by artist name" aria-label="Search artists" style={{width:"100%"}} /></label>
          {artistSearch.trim() === "" && recommendedArtists.length > 0 && <div style={{margin:"0 0 22px"}}><div className="eyebrow">PICKED FROM THE SONIQ COMMUNITY</div><h3 style={{margin:"6px 0 12px"}}>Recommended artists</h3><div className="artist-directory-grid" style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(210px,1fr))",gap:"14px"}}>{recommendedArtists.map(artist => <article key={`recommended-${artist.id}`} className="artist-access" style={{margin:0}}>{artist.cover_url && <img src={artist.cover_url} alt={artist.display_name + ' cover'} style={{width:'100%',height:'110px',borderRadius:'12px',objectFit:'cover',marginBottom:'14px'}}/>}{artist.avatar_url ? <img src={artist.avatar_url} alt={artist.display_name + ' profile'} style={{width:'76px',height:'76px',borderRadius:'50%',objectFit:'cover',marginBottom:'14px',border:'2px solid rgba(255,255,255,.16)'}}/> : <div className="brand-symbol" style={{marginBottom:"14px"}}>{(artist.display_name || "A").trim().charAt(0).toUpperCase()}</div>}<div style={{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap",margin:"0 0 6px"}}><h3 style={{margin:0}}>{artist.display_name}</h3>{(artist.follower_count || 0) >= 10 && <span title="Popular artist: 10 or more followers" style={{fontSize:"10px",fontWeight:800,letterSpacing:"0.5px",color:"#fbbf24",border:"1px solid rgba(251,191,36,.45)",borderRadius:"999px",padding:"3px 7px"}}>✦ POPULAR</span>}</div><p style={{margin:"0 0 14px"}}>{artist.follower_count || 0} {(artist.follower_count || 0) === 1 ? "follower" : "followers"}</p><div style={{display:"flex",gap:"8px",flexWrap:"wrap"}}><button type="button" className="primary-button" disabled={followBusyId === artist.id} onClick={() => toggleArtistFollow(artist)}>{followBusyId === artist.id ? "Please wait…" : "Follow artist +"}</button><button type="button" className="outline-button" onClick={() => shareArtist(artist)}>Share ↗</button></div></article>)}</div></div>}
          <h3 style={{margin:"0 0 12px"}}>{artistSearch.trim() ? "Search results" : "All artists"}</h3>
          {artistDirectoryLoading ? <p className="form-help">Loading artist profiles…</p>
            : publicArtists.length === 0 ? <p className="form-help">Artist profiles will appear here when artists are approved.</p>
            : discoverableArtists.length === 0 ? <p className="form-help">No artists match that search. Try another name.</p>
            : <div className="artist-directory-grid" style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(210px,1fr))',gap:'14px'}}>
              {discoverableArtists.map(artist => <article key={artist.id} className="artist-access" style={{margin:0}}>
                {artist.cover_url && <img src={artist.cover_url} alt={artist.display_name + ' cover'} style={{width:'100%',height:'110px',borderRadius:'12px',objectFit:'cover',marginBottom:'14px'}}/>}
                {artist.avatar_url ? <img src={artist.avatar_url} alt={artist.display_name + ' profile'} style={{width:'76px',height:'76px',borderRadius:'50%',objectFit:'cover',marginBottom:'14px',border:'2px solid rgba(255,255,255,.16)'}}/> : <div className="brand-symbol" style={{marginBottom:'14px'}}>{(artist.display_name || 'A').trim().charAt(0).toUpperCase()}</div>}
                <div style={{display:'flex',alignItems:'center',gap:'8px',flexWrap:'wrap',margin:'0 0 6px'}}><h3 style={{margin:0}}>{artist.display_name}</h3>{(artist.follower_count || 0) >= 10 && <span title="Popular artist: 10 or more followers" style={{fontSize:'10px',fontWeight:800,letterSpacing:'0.5px',color:'#fbbf24',border:'1px solid rgba(251,191,36,.45)',borderRadius:'999px',padding:'3px 7px'}}>✦ POPULAR</span>}</div>
                {artist.bio && <p style={{margin:'0 0 10px',opacity:.82,lineHeight:1.5}}>{artist.bio}</p>}<p style={{margin:'0 0 14px'}}>{artist.follower_count} {artist.follower_count === 1 ? 'follower' : 'followers'}</p>
                <button type="button" className={followedArtistIds.includes(artist.id) ? 'outline-button' : 'primary-button'} disabled={followBusyId === artist.id || user?.id === artist.id} onClick={() => toggleArtistFollow(artist)}>
                  {followBusyId === artist.id ? 'Please wait…' : user?.id === artist.id ? 'Your profile' : followedArtistIds.includes(artist.id) ? 'Following ✓' : 'Follow artist +'}
                </button>
                <button type="button" className="outline-button" style={{marginTop:'8px'}} onClick={() => shareArtist(artist)}>Share profile ↗</button>
                {user?.id === artist.id && artistRole === 'artist' && <section className="artist-dashboard" style={{marginTop:'18px',paddingTop:'16px',borderTop:'1px solid rgba(255,255,255,.12)',textAlign:'left'}}>
                  <div className="eyebrow">YOUR PROFILE PREVIEW</div>
                  <h3 style={{margin:'6px 0 4px'}}>Artist insights</h3>
                  <p className="form-help">Your audience and song performance at a glance.</p>
                  {artistDashboardLoading ? <p className="form-help">Loading your statistics…</p>
                    : artistDashboardError ? <p role="alert" className="form-help">Could not load statistics: {artistDashboardError}</p>
                    : <>
                      <div style={{display:'grid',gridTemplateColumns:'repeat(3,minmax(0,1fr))',gap:'8px',margin:'12px 0'}}>
                        <div><strong style={{fontSize:'20px'}}>{artistDashboard.followers.toLocaleString('en-UG')}</strong><small style={{display:'block'}}>Followers</small></div>
                        <div><strong style={{fontSize:'20px'}}>{artistDashboard.totalPlays.toLocaleString('en-UG')}</strong><small style={{display:'block'}}>Total plays</small></div>
                        <div><strong style={{fontSize:'20px'}}>{artistDashboard.weeklyPlays.toLocaleString('en-UG')}</strong><small style={{display:'block'}}>This week</small></div>
                      </div>
                      <h4 style={{margin:'12px 0 6px'}}>Top songs</h4>
                      {artistDashboard.topSongs.length === 0 || artistDashboard.topSongs.every(song => song.plays === 0)
                        ? <p className="form-help">Your song rankings will appear as listeners play your music.</p>
                        : <div className="submission-items">{artistDashboard.topSongs.slice(0,3).map((song,index) => <div key={song.id} className="growth-rank"><b>{index+1}</b><span>{song.title}</span><strong>{song.plays} plays</strong></div>)}</div>}
                    </>}
                  <button type="button" className="outline-button" style={{marginTop:'12px'}} onClick={() => setTrackListVersion(version => version + 1)}>Refresh insights ↻</button>
                </section>}
              </article>)}
            </div>}
        </section>
        {!user ? <div className="artist-access"><p>Sign in or create an account to apply and manage your music.</p><div style={{display:'flex',gap:'10px',flexWrap:'wrap'}}><button className="outline-button" onClick={() => openAuth('login')}>Sign in</button><button className="primary-button" onClick={() => openAuth('signup','artist')}>Sign up as an artist <span>↗</span></button></div></div>
        : artistStatusLoading ? <p className="page-intro">Checking your artist application…</p>
        : artistRole === 'artist' ? <>
        <form className="artist-form" onSubmit={saveArtistProfile} style={{marginBottom:"22px"}}>
          <h2 className="form-heading">Your public artist profile</h2>
          <p className="form-help">Add a short biography, profile photo and cover banner so listeners can recognise you.</p>
          <label>Artist biography<textarea rows="4" maxLength="500" value={artistBio} onChange={e => setArtistBio(e.target.value)} placeholder="Tell listeners about your music, story and sound…" /></label>
          <label>Profile picture (JPG, PNG or WebP, max 5 MB)<input type="file" accept="image/jpeg,image/png,image/webp" onChange={e => setArtistAvatarFile(e.target.files?.[0] || null)}/><small>{artistAvatarFile ? artistAvatarFile.name : "Choose a square artist photo."}</small></label>
          <label>Cover banner (JPG, PNG or WebP, max 5 MB)<input type="file" accept="image/jpeg,image/png,image/webp" onChange={e => setArtistBannerFile(e.target.files?.[0] || null)}/><small>{artistBannerFile ? artistBannerFile.name : "Choose a wide banner image."}</small></label>
          <button className="primary-button" type="submit" disabled={artistProfileSaving || !artistProfileLoaded}>{artistProfileSaving ? "Saving profile…" : "Save artist profile ↗"}</button>
        </form>
        <form id="soniq-upload-form" className="artist-form upload-form" onSubmit={submitTrack}>
          <h2 className="form-heading">Artist upload dashboard</h2>
          <p className="form-help">Upload music you own or are authorised to distribute. Every submission is reviewed before publication.</p>
          <label>Song title<input required value={uploadTitle} onChange={e => setUploadTitle(e.target.value)} placeholder="Enter song title"/></label>
          <label>Genre<select value={uploadGenre} onChange={e => setUploadGenre(e.target.value)}>{['Afrobeats','Afropop','Dancehall','R&B','Gospel','Hip-hop','Other'].map(g => <option key={g}>{g}</option>)}</select></label>
          <label>Song description<textarea rows="3" value={uploadDescription} onChange={e => setUploadDescription(e.target.value)} placeholder="Tell listeners about this song"/></label>
          <label>Download price (UGX)<input required type="number" min="0" step="100" value={uploadPrice} onChange={e => setUploadPrice(e.target.value)}/></label>
          <div className="audio-picker-field"><label htmlFor="soniq-audio-file">Audio file (max 50 MB)</label><button className="outline-button" type="button" onClick={() => audioInputRef.current?.click()}>Choose MP3 file</button><small aria-live="polite">{audioFile ? `Selected: ${audioFile.name}` : "Choose your MP3 audio file."}</small><small style={{display:'block',marginTop:'8px',color:'#d99b72'}}>Diagnostic: {audioDebug}</small></div>
          <label>Cover artwork (JPG, PNG or WebP, max 5 MB)<input required type="file" name="cover" accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp" onChange={e => setCoverFile(e.currentTarget.files?.[0] || null)}/><small aria-live="polite">{coverFile ? `Selected: ${coverFile.name}` : "Choose your cover artwork."}</small></label>
          <label className="rights-check"><input type="checkbox" checked={rightsConfirmed} onChange={e => setRightsConfirmed(e.target.checked)}/> I own this music or have permission from all relevant rights holders to distribute it on SONIQ.</label>
          <button className="primary-button" type="submit" disabled={uploadBusy}>{uploadBusy ? 'Uploading…' : 'Upload song for review'} <span>↗</span></button>
          <small>Audio is stored privately. Your song stays pending until SONIQ reviews it.</small>
          <section className="submission-list" aria-labelledby="my-submissions-heading" style={{marginTop:'32px',paddingTop:'24px',borderTop:'1px solid rgba(255,255,255,.12)'}}>
            <h2 id="my-submissions-heading" className="form-heading">My song submissions</h2>
            <p className="form-help">Check the review status of the music you have uploaded.</p>
            {artistTracksLoading ? <p className="form-help">Loading your submissions…</p>
              : artistTracksError ? <p role="alert" className="form-help">Could not load submissions: {artistTracksError}</p>
              : artistTracks.length === 0 ? <p className="form-help">You have not submitted any songs yet.</p>
              : <div className="submission-items">{artistTracks.map(track => <article key={track.id} className="submission-item" style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:'16px',padding:'14px 0',borderBottom:'1px solid rgba(255,255,255,.08)'}}>
                  <div><h3 style={{margin:'0 0 5px'}}>{track.title}</h3><small>{track.genre || 'Genre not specified'} · UGX {Number(track.price_ugx || 0).toLocaleString('en-UG')}</small><small style={{display:'block',opacity:.65,marginTop:'4px'}}>Submitted {new Date(track.created_at).toLocaleDateString()}</small></div>
                  <span className={`submission-status status-${track.status}`} style={{whiteSpace:'nowrap',fontSize:'12px',fontWeight:700,padding:'6px 10px',borderRadius:'20px',background:track.status === 'pending' ? 'rgba(234,179,8,.14)' : track.status === 'published' ? 'rgba(34,197,94,.14)' : 'rgba(239,68,68,.14)',color:track.status === 'pending' ? '#eab308' : track.status === 'published' ? '#4ade80' : '#f87171'}}>{track.status === 'pending' ? 'Pending review' : track.status === 'published' ? 'Approved' : 'Rejected'}</span>
                </article>)}</div>}
          </section>
        </form>
        </>
        : applicationStatus === 'pending' ? <div className="artist-access"><h2>Application under review</h2><p>Your artist application has been received. Upload access will appear here after approval.</p></div>
        : applicationStatus === 'rejected' ? <div className="artist-access"><h2>Application not approved</h2><p>Your application was not approved. Please contact SONIQ support if you need more information.</p></div>
        : <form className="artist-form" onSubmit={async e => {
          e.preventDefault();
          if (!user) { openAuth('login'); return; }
          if (!supabase) { showDemo('SONIQ database connection is unavailable. Please try again later.'); return; }
          const { error } = await supabase.from('artist_applications').insert({
            user_id: user.id,
            stage_name: artistName.trim(),
            contact_email: artistEmail.trim(),
            bio: songTitle.trim()
          });
          if (error) showDemo(error.code === '23505' ? 'You have already submitted an artist application.' : error.message);
          else { showDemo('Your artist application has been submitted for review.'); setArtistName(''); setSongTitle(''); setArtistEmail(''); }
        }}><label>Artist or stage name<input required value={artistName} onChange={e => setArtistName(e.target.value)} placeholder="Your artist name"/></label><label>Song or project title<input required value={songTitle} onChange={e => setSongTitle(e.target.value)} placeholder="What are you working on?"/></label><label>Email address<input required type="email" value={artistEmail} onChange={e => setArtistEmail(e.target.value)} placeholder="you@example.com"/></label><button className="primary-button" type="submit">Continue <span>↗</span></button><small>Applications are saved securely for review. Upload access is granted only after approval.</small></form>}</section>}
      {active === 'Admin' && artistRole === 'admin' && <section className="page-section">
        <div className="eyebrow">SONIQ MANAGEMENT</div><h1 className="page-title">Song review<br/><em>dashboard.</em></h1>
        <p className="page-intro">Review artist applications and song submissions.</p>
        <div className="artist-form" style={{marginBottom:'28px'}}>
          <h2 className="form-heading">MTN Mobile Money payments</h2>
          <p className="form-help">Compare each transaction ID with your MTN confirmation message before approving.</p>
          {adminPaymentsLoading ? <p className="form-help">Loading payments…</p>
            : adminPaymentsError ? <p role="alert" className="form-help">Could not load payments: {adminPaymentsError}</p>
            : adminPayments.length === 0 ? <p className="form-help">No payment submissions yet.</p>
            : <div className="submission-items">{adminPayments.map(payment => <article key={payment.id} className="submission-item" style={{padding:'14px 0',borderBottom:'1px solid rgba(255,255,255,.08)'}}>
                <div style={{display:'flex',justifyContent:'space-between',gap:'12px',flexWrap:'wrap'}}>
                  <div><h3 style={{margin:'0 0 5px'}}>{payment.tracks?.title || 'Song purchase'}</h3>
                    <small>{payment.profiles?.display_name || payment.profiles?.email || 'SONIQ listener'} · UGX {Number(payment.amount_ugx).toLocaleString('en-UG')}</small>
                    <small style={{display:'block',marginTop:'5px'}}>Payer: {payment.payer_phone || 'Not supplied'}</small>
                    <small style={{display:'block',marginTop:'5px'}}>MTN transaction ID: <strong>{payment.provider_reference}</strong></small>
                    <small style={{display:'block',marginTop:'5px'}}>{new Date(payment.created_at).toLocaleString()}</small>
                  </div><strong>{payment.payment_status === 'pending' ? 'Pending verification' : payment.payment_status === 'paid' ? 'Approved' : 'Rejected'}</strong>
                </div>
                {payment.payment_status === 'pending' && <div style={{display:'flex',gap:'10px',flexWrap:'wrap',marginTop:'12px'}}>
                  <button type="button" className="primary-button" disabled={paymentReviewBusyId === payment.id} onClick={() => reviewPayment(payment,'paid')}>{paymentReviewBusyId === payment.id ? 'Saving…' : 'Approve payment'}</button>
                  <button type="button" className="outline-button" disabled={paymentReviewBusyId === payment.id} onClick={() => reviewPayment(payment,'failed')}>Reject payment</button>
                </div>}
              </article>)}</div>}
        </div>
        <div className="artist-form" style={{marginBottom:'28px'}}>
          <h2 className="form-heading">Artist applications</h2>
          <p className="form-help">Approve an application to grant the artist permission to upload songs.</p>
          {adminApplicationsLoading ? <p className="form-help">Loading artist applications…</p>
            : adminApplicationsError ? <p role="alert" className="form-help">Could not load applications: {adminApplicationsError}</p>
            : adminApplications.length === 0 ? <p className="form-help">No artist applications yet.</p>
            : <div className="submission-items">{adminApplications.map(application => <article key={application.id} className="submission-item" style={{padding:'14px 0',borderBottom:'1px solid rgba(255,255,255,.08)'}}>
                <div style={{display:'flex',justifyContent:'space-between',gap:'12px',flexWrap:'wrap',alignItems:'center'}}>
                  <div><h3 style={{margin:'0 0 5px'}}>{application.stage_name}</h3><small>{application.contact_email} · {application.profiles?.display_name || application.profiles?.email || 'SONIQ user'}</small><small style={{display:'block',opacity:.65,marginTop:'4px'}}>Project: {application.bio || 'Not provided'} · {new Date(application.created_at).toLocaleDateString()}</small></div>
                  <strong>{application.status === 'pending' ? 'Pending' : application.status === 'approved' ? 'Approved' : 'Rejected'}</strong>
                </div>
                {application.status === 'pending' && <div style={{display:'flex',gap:'10px',flexWrap:'wrap',marginTop:'12px'}}>
                  <button type="button" className="primary-button" disabled={applicationReviewBusyId === application.id} onClick={() => reviewArtistApplication(application,'approved')}>{applicationReviewBusyId === application.id ? 'Saving…' : 'Approve artist'}</button>
                  <button type="button" className="outline-button" disabled={applicationReviewBusyId === application.id} onClick={() => reviewArtistApplication(application,'rejected')}>Reject application</button>
                </div>}
              </article>)}</div>}
        </div>
        <div className="artist-access" style={{marginBottom:'24px'}}><strong>{adminTracks.filter(t => t.status === 'pending').length}</strong><p>songs waiting for review</p></div>
        {adminTracksLoading ? <p className="page-intro">Loading submissions…</p>
          : adminTracksError ? <p role="alert" className="page-intro">Could not load submissions: {adminTracksError}</p>
          : adminTracks.length === 0 ? <div className="empty-library"><h3>No submissions yet</h3><p>New artist uploads will appear here.</p></div>
          : <div className="submission-items">{adminTracks.map(track => <article key={track.id} className="artist-form" style={{marginBottom:'18px'}}>
              <div style={{display:'flex',justifyContent:'space-between',gap:'12px',flexWrap:'wrap',alignItems:'center'}}>
                <div><h2 style={{margin:'0 0 6px'}}>{track.title}</h2><p style={{margin:'0 0 6px'}}>{track.profiles?.display_name || track.profiles?.email || 'Artist'} · {track.genre || 'Genre not specified'}</p><small>UGX {Number(track.price_ugx || 0).toLocaleString('en-UG')} · {new Date(track.created_at).toLocaleString()}</small></div>
                <strong>{track.status === 'pending' ? 'Pending review' : track.status === 'published' ? 'Approved' : 'Rejected'}</strong>
              </div>
              {track.description && <p>{track.description}</p>}
              {track.audio_path && (adminAudioUrls[track.id] ? <audio controls preload="none" src={adminAudioUrls[track.id]} onPlay={handleExclusiveAudioPlay} style={{width:'100%',marginTop:'14px'}}/> : <button type="button" className="outline-button" style={{marginTop:'14px'}} onClick={() => playAdminTrack(track)}>Load audio preview</button>)}
              {track.status === 'pending' ? <div style={{marginTop:'16px'}}>
                <label>Review note (required when rejecting)<textarea rows="2" value={reviewNotes[track.id] || ''} onChange={e => setReviewNotes(items => ({...items,[track.id]:e.target.value}))} placeholder="Reason for rejection or notes for the artist"/></label>
                <div style={{display:'flex',gap:'10px',flexWrap:'wrap',marginTop:'12px'}}>
                  <button type="button" className="primary-button" disabled={reviewBusyId === track.id} onClick={() => reviewTrack(track,'published')}>{reviewBusyId === track.id ? 'Saving…' : 'Approve song'}</button>
                  <button type="button" className="outline-button" disabled={reviewBusyId === track.id} onClick={() => reviewTrack(track,'rejected')}>Reject song</button>
                </div>
              </div> : track.review_note && <p style={{marginTop:'12px'}}><strong>Review note:</strong> {track.review_note}</p>}
            </article>)}</div>}
      </section>}
      {active === 'Downloads' && <section className="page-section"><div className="eyebrow">YOUR MUSIC LIBRARY</div><h1 className="page-title">Keep your<br/><em>favourites close.</em></h1><p className="page-intro">{user ? 'Your account is signed in. Purchased downloads will appear here once the secure payment and download system is connected.' : 'Sign in to access your personal library when purchases and downloads are enabled.'}</p><div className="empty-library"><span>↓</span><h3>Your library is waiting</h3><p>Discover a song and save it here.</p><button className="primary-button" onClick={() => user ? nav('Discover') : openAuth('login')}>{user ? 'Discover music' : 'Sign in'}</button></div></section>}
      {active === 'Premium' && <section className="page-section premium-page"><div className="eyebrow">MORE MUSIC. MORE YOU.</div><h1 className="page-title">Make room for<br/><em>every rhythm.</em></h1><p className="page-intro">Premium will add benefits like exclusive releases, special download bundles and an ad-light listening experience.</p><div className="price-card"><div className="eyebrow">SONIQ PREMIUM · PROPOSED</div><div className="price">UGX 3,000 <small>/ month</small></div><ul><li>Premium download access</li><li>Exclusive artist releases</li><li>Personal music library</li><li>Support independent artists</li></ul><button className="primary-button" onClick={() => showDemo('Premium payments are not enabled yet.')}>Coming soon</button><small>Proposed launch pricing; not yet for sale.</small></div></section>}
    </main>
    <footer className="footer"><div className="footer-brand"><span className="brand-symbol">S</span><span>SONIQ<span className="brand-dot">.</span></span></div><p>Music without limits.</p><div className="footer-bottom"><span>© 2026 SONIQ · Early access</span><span>Independent music. New discoveries.</span></div></footer>
    {installPromptOpen && <div className="install-backdrop" role="presentation" onMouseDown={e => { if (e.target === e.currentTarget) { setInstallPromptOpen(false); window.localStorage.setItem('soniq-install-prompt-dismissed', 'yes'); } }}>
      <section className="install-panel" role="dialog" aria-modal="true" aria-labelledby="install-title">
        <button className="install-close" type="button" aria-label="Close install prompt" onClick={() => { setInstallPromptOpen(false); window.localStorage.setItem('soniq-install-prompt-dismissed', 'yes'); }}>×</button>
        <div className="install-icon">S</div>
        <div className="eyebrow">TAKE SONIQ WITH YOU</div>
        <h2 id="install-title">Get the SONIQ app.</h2>
        <p>Install SONIQ on your Android phone for quick access to music, artist uploads and your downloads.</p>
        <a className="primary-button install-download" href="https://github.com/maktala/SONIQ/releases/download/soniq-android/app-debug.apk" download>Download Android APK <span>↓</span></a>
        <small>Android may ask you to allow installs from this source. Only install the SONIQ APK you downloaded from this official link.</small>
        <button className="install-later" type="button" onClick={() => { setInstallPromptOpen(false); window.localStorage.setItem('soniq-install-prompt-dismissed', 'yes'); }}>Maybe later</button>
      </section>
    </div>}
    {activePlayerTrack && listenerAudio[activePlayerTrack.id] && <div className={`soniq-player-backdrop${playerMinimized ? ' minimized' : ''}`} role="presentation" onMouseDown={e => { if (!playerMinimized && e.target === e.currentTarget) setPlayerMinimized(true); }}><section className={`soniq-player${playerMinimized ? ' minimized' : ''}`} role="dialog" aria-modal={!playerMinimized} aria-label={`Now playing ${activePlayerTrack.title}`} onClick={() => { if (playerMinimized) setPlayerMinimized(false); }} onTouchStart={handlePlayerTouchStart} onTouchEnd={handlePlayerTouchEnd} onTouchCancel={() => { playerTouchStart.current = null; }}><button type="button" className="soniq-player-close" onClick={e => { e.stopPropagation(); setPlayerMinimized(value => !value); }} aria-label={playerMinimized ? "Open full player" : "Minimize player"}>{playerMinimized ? '⌃' : '⌄'}</button><div className="eyebrow">NOW PLAYING ON SONIQ</div><div className="soniq-player-art"><Artwork track={activePlayerTrack}/></div><div className="soniq-player-details"><h2>{activePlayerTrack.title}</h2><p>{activePlayerTrack.artist}</p></div><audio key={activePlayerTrack.id} className="soniq-main-audio" controls autoPlay preload="auto" src={listenerAudio[activePlayerTrack.id]} onPlay={handleExclusiveAudioPlay} aria-label={`Playing ${activePlayerTrack.title}`}/><div className="soniq-player-navigation"><button type="button" className="soniq-track-button" onClick={e => { e.stopPropagation(); playAdjacentTrack(-1); }} disabled={audioActionBusy || publishedTracks.length < 2} aria-label="Play previous song">‹ <span>Previous</span></button><button type="button" className="soniq-track-button soniq-next-button" onClick={e => { e.stopPropagation(); playAdjacentTrack(1); }} disabled={audioActionBusy || publishedTracks.length < 2} aria-label="Play next song"><span>Next</span> ›</button></div><div className="soniq-player-footer"><span>{activePlayerTrack.genre || "Independent music"}</span><span>SONIQ • YOUR SOUND</span></div></section></div>}
    {notice && <div className="toast" role="status">{notice}<button onClick={() => setNotice('')}>×</button></div>}
    {purchaseTrack && <div className="auth-backdrop" role="presentation" onMouseDown={e => {if (e.target === e.currentTarget) setPurchaseTrack(null);}}><section className="auth-panel" role="dialog" aria-modal="true" aria-labelledby="purchase-title"><button className="auth-close" onClick={() => setPurchaseTrack(null)} aria-label="Close">×</button><div className="eyebrow">MTN MOBILE MONEY</div><h2 id="purchase-title">Buy this song</h2><p><strong>{purchaseTrack.title}</strong></p><p>{purchaseTrack.artist} · UGX {Number(purchaseTrack.price_ugx || 0).toLocaleString('en-UG')}</p>
      <div className="artist-form" style={{margin:'18px 0',padding:'16px'}}>
        <p style={{marginTop:0}}>Send the exact amount to this MTN Mobile Money number:</p>
        <h2 style={{margin:'8px 0'}}>0767221161</h2><strong>NAKAYEMBA HADIJJAH</strong>
        <small style={{display:'block',marginTop:'10px'}}>After sending, enter the transaction ID from the MTN confirmation SMS. Do not share your MoMo PIN.</small>
      </div>
      <div className="artist-form" style={{margin:'0 0 18px',padding:'16px'}}>
        <p style={{marginTop:0,fontWeight:700}}>Pay using MTN USSD</p>
        <p style={{margin:'0 0 12px'}}>1. Tap the button below to open the MTN USSD menu.</p>
        <a href="tel:*165%23" className="primary-button auth-submit" style={{display:'block',textAlign:'center',textDecoration:'none',marginBottom:'14px'}}>Dial *165#</a>
        <p style={{margin:'0 0 8px'}}>2. Choose <strong>Send Money</strong> and follow the MTN menu prompts.</p>
        <p style={{margin:'0 0 8px'}}>3. Enter the recipient number <strong>0767221161</strong>, then enter the exact song price shown above.</p>
        <p style={{margin:'0 0 8px'}}>4. Check the recipient name and amount, then confirm using your MoMo PIN only in the official MTN prompt.</p>
        <p style={{margin:0}}>5. Return to SONIQ and enter the transaction ID from your MTN confirmation SMS below.</p>
        <small style={{display:'block',marginTop:'12px'}}>The USSD menu is controlled by MTN, so menu options may vary. SONIQ cannot automatically fill in the amount or recipient.</small>
      </div>
      <form onSubmit={submitSongPayment}>
        {notice && <p role="status" style={{padding:"12px",borderRadius:"8px",background:"rgba(255,255,255,.08)",marginBottom:"14px"}}>{notice}</p>}
        <label style={{display:'block',marginBottom:'14px'}}>Your MTN number<input required type="tel" inputMode="tel" autoComplete="tel" maxLength={16} value={paymentPhone} onChange={e => setPaymentPhone(e.target.value)} placeholder="07XX XXX XXX"/></label>
        <label style={{display:'block',marginBottom:'16px'}}>MTN transaction ID<input required value={paymentReference} onChange={e => setPaymentReference(e.target.value.toUpperCase())} maxLength={64} placeholder="Enter transaction ID"/></label>
        <button type="submit" className="primary-button auth-submit" disabled={paymentSubmitting}>{paymentSubmitting ? 'Submitting…' : 'Submit payment for verification'}</button>
      </form>
      <small className="auth-footnote">Your song download unlocks only after the admin verifies the transaction against the MTN payment notification.</small>
    </section></div>}
    {authOpen && <div className="auth-backdrop" role="presentation" onMouseDown={e => {if (e.target === e.currentTarget) setAuthOpen(false);}}><section className="auth-panel" role="dialog" aria-modal="true" aria-labelledby="auth-title"><button className="auth-close" onClick={() => setAuthOpen(false)} aria-label="Close">×</button><div className="eyebrow">WELCOME TO SONIQ</div><h2 id="auth-title">{authMode === 'signup' ? 'Create your account' : authMode === 'login' ? 'Welcome back' : 'Reset your password'}</h2><p>{authMode === 'signup' ? 'Choose how you want to use SONIQ.' : authMode === 'login' ? 'Sign in to continue to your music.' : 'We will email you a secure password reset link.'}</p>{authMode === 'signup' && <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'10px',margin:'18px 0'}}><button type="button" className={accountType === 'listener' ? 'primary-button' : 'outline-button'} onClick={() => setAccountType('listener')} aria-pressed={accountType === 'listener'}><strong>Listener</strong><small style={{display:'block',marginTop:'5px'}}>Discover, play and download music</small></button><button type="button" className={accountType === 'artist' ? 'primary-button' : 'outline-button'} onClick={() => setAccountType('artist')} aria-pressed={accountType === 'artist'}><strong>Artist</strong><small style={{display:'block',marginTop:'5px'}}>Apply to share your music</small></button></div>}{accountType === 'artist' && <p className="form-help" style={{marginTop:'-6px',marginBottom:'18px'}}>Create your account, submit your artist application, and wait for approval before uploading your music.</p>}<form onSubmit={submitAuth}>{authMode === 'signup' && <label>Your name<input required value={displayName} onChange={e => setDisplayName(e.target.value)} placeholder="Your name" autoComplete="name"/></label>}<label>Email address<input required type="email" value={authEmail} onChange={e => setAuthEmail(e.target.value)} placeholder="you@example.com" autoComplete="email"/></label>{authMode !== 'reset' && <label>Password<input required type={showPassword ? "text" : "password"} minLength="8" value={password} onChange={e => setPassword(e.target.value)} placeholder="At least 8 characters" autoComplete={authMode === 'signup' ? 'new-password' : 'current-password'}/><button type="button" className="auth-show-password" onClick={() => setShowPassword(value => !value)} aria-pressed={showPassword}>{showPassword ? "Hide password" : "Show password"}</button></label>}{authError && <div className="auth-error" role="alert">{authError}</div>}<button className="primary-button auth-submit" type="submit" disabled={busy}>{busy ? 'Please wait…' : authMode === 'signup' ? 'Create account' : authMode === 'login' ? 'Sign in' : 'Send reset link'}</button></form><div className="auth-switch">{authMode === 'signup' ? <>Already have an account? <button onClick={() => openAuth('login')}>Sign in</button></> : authMode === 'login' ? <>New to SONIQ? <button onClick={() => openAuth('signup')}>Create account</button><button className="forgot-link" onClick={() => openAuth('reset')}>Forgot password?</button></> : <>Remembered it? <button onClick={() => openAuth('login')}>Back to sign in</button></>}</div><small className="auth-footnote">By continuing, you agree to use SONIQ responsibly. Email confirmation may be required.</small></section></div>}
  </div>;
}
export default App;
