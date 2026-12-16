import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, ImageOff, X } from 'lucide-react';
import { formatDateTime } from '../../utils/formatters';

// Progress pictures for one project. The parent owns filtering (milestone /
// date range) and the empty state; this component only renders and inspects.
export default function ProgressGallery({ media }) {
  const [openIndex, setOpenIndex] = useState(null);
  const [failedIds, setFailedIds] = useState(() => new Set());
  const lastFocused = useRef(null);
  const closeButton = useRef(null);

  const markFailed = (id) => {
    setFailedIds((current) => {
      if (current.has(id)) return current;
      const next = new Set(current);
      next.add(id);
      return next;
    });
  };

  const openAt = (index) => {
    // Remember the trigger so closing the viewer returns focus to it.
    lastFocused.current = document.activeElement;
    setOpenIndex(index);
  };

  const close = useCallback(() => {
    setOpenIndex(null);
    if (lastFocused.current && typeof lastFocused.current.focus === 'function') {
      lastFocused.current.focus();
    }
  }, []);

  useEffect(() => {
    if (openIndex === null) return undefined;

    closeButton.current?.focus();

    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        close();
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        setOpenIndex((index) => (index + 1) % media.length);
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        setOpenIndex((index) => (index - 1 + media.length) % media.length);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [openIndex, media.length, close]);

  if (!media.length) return null;

  const active = openIndex === null ? null : media[openIndex];

  return (
    <>
      <div className="gallery">
        {media.map((item, index) => (
          <button
            key={item.id}
            type="button"
            className="gallery__tile"
            onClick={() => openAt(index)}
            aria-label={`Open progress picture: ${item.caption || 'untitled'}, captured ${formatDateTime(item.captured_at)}`}
          >
            {failedIds.has(item.id) ? (
              <span className="gallery__fallback" aria-hidden="true">
                <ImageOff size={22} />
              </span>
            ) : (
              <img
                src={item.url}
                alt={item.caption || `Progress picture captured ${formatDateTime(item.captured_at)}`}
                loading="lazy"
                onError={() => markFailed(item.id)}
              />
            )}
            <span className="gallery__caption">
              {item.caption || item.location_tag || formatDateTime(item.captured_at)}
            </span>
          </button>
        ))}
      </div>

      {active ? (
        <div className="lightbox" role="presentation" onClick={close}>
          <div
            className="lightbox__panel"
            role="dialog"
            aria-modal="true"
            aria-label={active.caption || 'Progress picture'}
            onClick={(event) => event.stopPropagation()}
          >
            <button
              ref={closeButton}
              type="button"
              className="lightbox__close icon-button"
              onClick={close}
              aria-label="Close picture viewer"
            >
              <X size={18} />
            </button>

            {media.length > 1 ? (
              <button
                type="button"
                className="lightbox__nav lightbox__nav--prev"
                onClick={() => setOpenIndex((index) => (index - 1 + media.length) % media.length)}
                aria-label="Previous picture"
              >
                <ChevronLeft size={22} />
              </button>
            ) : null}

            <figure className="lightbox__figure">
              {failedIds.has(active.id) ? (
                <span className="gallery__fallback gallery__fallback--large" aria-hidden="true">
                  <ImageOff size={32} />
                </span>
              ) : (
                <img
                  src={active.url}
                  alt={active.caption || `Progress picture captured ${formatDateTime(active.captured_at)}`}
                  onError={() => markFailed(active.id)}
                />
              )}
              <figcaption>
                <strong>{active.caption || 'Progress picture'}</strong>
                <span>
                  {formatDateTime(active.captured_at)}
                  {active.location_tag ? ` · ${active.location_tag}` : ''}
                </span>
                {active.uploader_role ? <span>Uploaded by {active.uploader_role}</span> : null}
              </figcaption>
            </figure>

            {media.length > 1 ? (
              <button
                type="button"
                className="lightbox__nav lightbox__nav--next"
                onClick={() => setOpenIndex((index) => (index + 1) % media.length)}
                aria-label="Next picture"
              >
                <ChevronRight size={22} />
              </button>
            ) : null}

            <span className="lightbox__counter" aria-live="polite">
              {openIndex + 1} / {media.length}
            </span>
          </div>
        </div>
      ) : null}
    </>
  );
}
