import { useCallback, useEffect, useRef, useState } from 'react';
import { Pause, Play, Volume2, VolumeX } from 'lucide-react';
import './HawthorneMotionShowcase.css';

const WEBM_SOURCE = '/hawthorne/hawthorne-motion-720.webm';
const MP4_SOURCE = '/hawthorne/hawthorne-motion-720.mp4';
const POSTER_SOURCE = '/hawthorne/hawthorne-motion-poster.webp';

function mediaPreference() {
  if (typeof window === 'undefined') return { reducedMotion: false, saveData: false };
  return {
    reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    saveData: Boolean(navigator.connection?.saveData),
  };
}

export default function HawthorneMotionShowcase({ describedBy = 'hawthorne-motion-summary' }) {
  const wrapperRef = useRef(null);
  const videoRef = useRef(null);
  const manualPlayRef = useRef(false);
  const [sourcesLoaded, setSourcesLoaded] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [preference, setPreference] = useState(mediaPreference);

  const motionRestricted = preference.reducedMotion || preference.saveData;

  const playVideo = useCallback(async () => {
    const video = videoRef.current;
    if (!video || hasError) return;
    try {
      await video.play();
      setIsPlaying(true);
    } catch {
      setIsPlaying(false);
    }
  }, [hasError]);

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setPreference(mediaPreference());
    query.addEventListener?.('change', update);
    navigator.connection?.addEventListener?.('change', update);
    return () => {
      query.removeEventListener?.('change', update);
      navigator.connection?.removeEventListener?.('change', update);
    };
  }, []);

  useEffect(() => {
    const wrapper = wrapperRef.current;
    if (!wrapper || typeof IntersectionObserver === 'undefined') return undefined;

    const loader = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !motionRestricted) setSourcesLoaded(true);
    }, { rootMargin: '450px 0px 450px', threshold: 0 });
    const playback = new IntersectionObserver(([entry]) => {
      setIsVisible(entry.isIntersecting);
      if (!entry.isIntersecting) {
        videoRef.current?.pause();
        setIsPlaying(false);
      }
    }, { threshold: 0.12 });

    loader.observe(wrapper);
    playback.observe(wrapper);
    return () => {
      loader.disconnect();
      playback.disconnect();
    };
  }, [motionRestricted]);

  useEffect(() => {
    if (!sourcesLoaded || !videoRef.current) return;
    videoRef.current.load();
    if (isVisible && (manualPlayRef.current || !motionRestricted)) playVideo();
  }, [isVisible, motionRestricted, playVideo, sourcesLoaded]);

  useEffect(() => {
    if (!sourcesLoaded || !isVisible || motionRestricted || manualPlayRef.current) return;
    playVideo();
  }, [isVisible, motionRestricted, playVideo, sourcesLoaded]);

  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.hidden) {
        videoRef.current?.pause();
        setIsPlaying(false);
      } else if (isVisible && sourcesLoaded && !motionRestricted) {
        playVideo();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, [isVisible, motionRestricted, playVideo, sourcesLoaded]);

  const togglePlayback = () => {
    const video = videoRef.current;
    if (!video || hasError) return;
    if (isPlaying) {
      video.pause();
      setIsPlaying(false);
      return;
    }
    manualPlayRef.current = true;
    if (!sourcesLoaded) {
      setSourcesLoaded(true);
      return;
    }
    playVideo();
  };

  const toggleSound = () => {
    const video = videoRef.current;
    if (!video || hasError) return;
    manualPlayRef.current = true;
    const nextMuted = !video.muted;
    video.muted = nextMuted;
    setIsMuted(nextMuted);
    if (!sourcesLoaded) {
      setSourcesLoaded(true);
      return;
    }
    playVideo();
  };

  return (
    <div
      ref={wrapperRef}
      className={`hawthorne-motion${hasError ? ' hawthorne-motion--error' : ''}`}
      data-sources-loaded={sourcesLoaded ? 'true' : 'false'}
      data-motion-restricted={motionRestricted ? 'true' : 'false'}
    >
      <div className="hawthorne-motion__stage">
        <video
          ref={videoRef}
          className="hawthorne-motion__video"
          poster={POSTER_SOURCE}
          muted={isMuted}
          playsInline
          loop
          preload="none"
          aria-label="Apresentação visual do acompanhamento Hawthorne"
          aria-describedby={describedBy}
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          onError={() => {
            setHasError(true);
            setIsPlaying(false);
          }}
        >
          {sourcesLoaded && <source src={WEBM_SOURCE} type="video/webm; codecs=vp9,opus" />}
          {sourcesLoaded && <source src={MP4_SOURCE} type="video/mp4; codecs=avc1.640028,mp4a.40.2" />}
        </video>

        <div className="hawthorne-motion__controls" role="group" aria-label="Controles da apresentação">
          <button
            type="button"
            onClick={togglePlayback}
            disabled={hasError}
            aria-label={isPlaying ? 'Pausar apresentação do Hawthorne' : 'Reproduzir apresentação do Hawthorne'}
            aria-pressed={isPlaying}
          >
            {isPlaying ? <Pause size={19} aria-hidden="true" /> : <Play size={19} aria-hidden="true" />}
          </button>
          <button
            type="button"
            onClick={toggleSound}
            disabled={hasError}
            aria-label={isMuted ? 'Ativar som da apresentação' : 'Desativar som da apresentação'}
            aria-pressed={!isMuted}
          >
            {isMuted ? <VolumeX size={19} aria-hidden="true" /> : <Volume2 size={19} aria-hidden="true" />}
          </button>
        </div>

        {motionRestricted && !sourcesLoaded && (
          <p className="hawthorne-motion__preference">Reprodução automática desativada pelas preferências do dispositivo.</p>
        )}
        {hasError && (
          <p className="hawthorne-motion__fallback" role="status">A apresentação não pôde ser carregada. O resumo completo continua disponível nesta seção.</p>
        )}
      </div>

      <noscript>
        <video controls playsInline preload="none" poster={POSTER_SOURCE} aria-describedby={describedBy}>
          <source src={MP4_SOURCE} type="video/mp4" />
        </video>
      </noscript>
    </div>
  );
}
