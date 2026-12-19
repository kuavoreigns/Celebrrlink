import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';

const TreeScene = lazy(() => import('./TreeScene.jsx').then((module) => ({ default: module.TreeScene })));

const MESSAGE_LIMIT = 280;
const NAME_LIMIT = 48;

function TreeMark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 32 32" fill="none">
      <path d="M16 3 10.4 11h3.1L8 18h4l-5 7h18l-5-7h4l-5.5-7h3.1L16 3Z" fill="currentColor" />
      <path d="M14 25v4h4v-4" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}

function ShareMark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none">
      <path
        d="M12.5 3.75h3.75V7.5M9.5 10.5l6.5-6.5M15 10v5.25a1 1 0 0 1-1 1H4.75a1 1 0 0 1-1-1V5.75a1 1 0 0 1 1-1H10"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function GiftPlusMark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" fill="none">
      <path d="M8 3.5v9M3.5 8h9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

function CloseMark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none">
      <path d="m5 5 10 10M15 5 5 15" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

function EmptyTreeMark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" fill="none">
      <path d="m8 1.8 1.55 4.65L14.2 8l-4.65 1.55L8 14.2l-1.55-4.65L1.8 8l4.65-1.55L8 1.8Z" fill="currentColor" />
    </svg>
  );
}

function formatDate(value) {
  const timestamp = Date.parse(value);
  if (!Number.isFinite(timestamp)) return '';
  return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' }).format(timestamp);
}

function App() {
  const [messages, setMessages] = useState([]);
  const [message, setMessage] = useState('');
  const [sender, setSender] = useState('');
  const [website, setWebsite] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [formError, setFormError] = useState('');
  const [submitStatus, setSubmitStatus] = useState('');
  const [shareStatus, setShareStatus] = useState('');
  const [showLink, setShowLink] = useState(false);
  const [selectedGift, setSelectedGift] = useState(null);
  const linkInput = useRef(null);
  const dialogCloseButton = useRef(null);
  const previouslyFocused = useRef(null);

  const loadMessages = useCallback(async () => {
    setIsLoading(true);
    setLoadError('');

    try {
      const response = await fetch('/api/messages');
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'The tree could not load. Please try again.');
      if (!Array.isArray(data.messages)) throw new Error('The saved gifts could not be read.');
      setMessages(data.messages);
      return true;
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : 'The tree could not load. Please try again.');
      return false;
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadMessages();
  }, [loadMessages]);

  useEffect(() => {
    if (!selectedGift) return undefined;
    previouslyFocused.current = document.activeElement;
    dialogCloseButton.current?.focus();
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setSelectedGift(null);
        return;
      }

      if (event.key === 'Tab') {
        event.preventDefault();
        dialogCloseButton.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      previouslyFocused.current?.focus?.();
    };
  }, [selectedGift]);

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError('');
    setSubmitStatus('');

    const trimmedMessage = message.trim();
    if (!trimmedMessage) {
      setFormError('Write a little holiday wish before adding your gift.');
      return;
    }

    setIsSaving(true);
    try {
      const response = await fetch('/api/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: trimmedMessage, sender: sender.trim(), website }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Your gift could not be saved. Please try again.');
      if (!data.message) throw new Error('The tree did not confirm your gift. Please try again.');

      setMessages((current) => [...current, data.message]);
      setMessage('');
      setSubmitStatus('Your wish is now a gift on the tree.');
      if (loadError) await loadMessages();
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Your gift could not be saved. Please try again.');
    } finally {
      setIsSaving(false);
    }
  }

  async function handleShare() {
    setShareStatus('');
    const shareData = {
      title: 'Our Christmas Tree',
      text: 'Add a holiday wish to our Christmas tree.',
      url: window.location.href,
    };

    if (navigator.share) {
      try {
        await navigator.share(shareData);
        setShareStatus('Your tree link is ready to share.');
        return;
      } catch (error) {
        if (error instanceof Error && error.name === 'AbortError') return;
      }
    }

    try {
      await navigator.clipboard.writeText(shareData.url);
      setShareStatus('Tree link copied. Send it to your friends.');
    } catch {
      setShowLink(true);
      setShareStatus('Copy the tree link below to share it.');
      requestAnimationFrame(() => {
        linkInput.current?.focus();
        linkInput.current?.select();
      });
    }
  }

  return (
    <div className="app-shell">
      <header className="site-header">
        <a className="brand" href="/" aria-label="Our Christmas Tree home">
          <span className="brand-mark"><TreeMark /></span>
          <span>Our Christmas Tree</span>
        </a>
        <div className="header-actions">
          <span className="share-status" role="status" aria-live="polite">{shareStatus}</span>
          <button className="share-button" type="button" onClick={handleShare}>
            <ShareMark />
            <span>Share this tree</span>
          </button>
        </div>
      </header>

      {showLink && (
        <div className="share-link-wrap">
          <label htmlFor="share-link">Your tree link</label>
          <input
            ref={linkInput}
            id="share-link"
            className="share-link-input"
            value={window.location.href}
            readOnly
            onFocus={(event) => event.target.select()}
          />
        </div>
      )}

      <main>
        <section className="welcome" aria-labelledby="page-title">
          <div className="welcome-copy">
            <h1 id="page-title">Our Christmas tree</h1>
            <p>A little holiday wish becomes a gift for everyone to see.</p>
          </div>
          <p className="guest-note">Everyone with the link can add a wish.</p>
        </section>

        <section className="tree-workspace" aria-label="Add a wish to the Christmas tree">
          <div className="tree-column">
            <div className="tree-stage">
              <div className="tree-stage-heading">
                <span className="tree-count">{messages.length} {messages.length === 1 ? 'gift' : 'gifts'}</span>
                <span className="tree-hint">Drag to turn the tree · Select a gift to read it</span>
              </div>
              <div className="tree-canvas-wrap">
                <Suspense fallback={<div className="scene-fallback" role="status">Getting the tree ready…</div>}>
                  <TreeScene messages={messages} onSelectGift={setSelectedGift} />
                </Suspense>
                {messages.length === 0 && !isLoading && !loadError && (
                  <div className="empty-tree-note" role="status">
                    <span className="empty-tree-star"><EmptyTreeMark /></span>
                    <span>The first gift is waiting for you</span>
                  </div>
                )}
              </div>
              <div className="tree-stage-footer">
                <span className="tree-ground-mark" aria-hidden="true" />
                <span>Every wish has a place here.</span>
              </div>
            </div>
            {loadError && (
              <div className="load-error" role="alert">
                <span>{loadError}</span>
                <button type="button" onClick={() => void loadMessages()}>Try again</button>
              </div>
            )}
          </div>

          <aside className="message-panel" aria-labelledby="form-title">
            <div className="panel-heading">
              <span className="panel-mark" aria-hidden="true"><TreeMark /></span>
              <h2 id="form-title">Leave a little wish</h2>
              <p>Write a message and we’ll wrap it up as a gift.</p>
            </div>
            <form className="gift-form" onSubmit={handleSubmit} noValidate>
              <div className="honeypot" aria-hidden="true">
                <label htmlFor="website">Website</label>
                <input
                  id="website"
                  name="website"
                  type="text"
                  value={website}
                  onChange={(event) => setWebsite(event.target.value)}
                  tabIndex={-1}
                  autoComplete="off"
                />
              </div>
              <label htmlFor="wish-message">Your holiday message</label>
              <textarea
                id="wish-message"
                name="message"
                placeholder="Wishing you a season full of little joys…"
                value={message}
                onChange={(event) => {
                  setMessage(event.target.value);
                  setFormError('');
                  setSubmitStatus('');
                }}
                maxLength={MESSAGE_LIMIT}
                rows={5}
                required
                aria-describedby="message-count form-feedback"
              />
              <div className="field-meta">
                <span>Keep it kind and merry.</span>
                <span id="message-count">{message.length}/{MESSAGE_LIMIT}</span>
              </div>

              <label htmlFor="wish-sender">Your name <span className="optional-label">Optional</span></label>
              <input
                id="wish-sender"
                name="sender"
                type="text"
                placeholder="So they know who it’s from"
                value={sender}
                onChange={(event) => setSender(event.target.value)}
                maxLength={NAME_LIMIT}
                autoComplete="name"
              />

              <p
                id="form-feedback"
                className={`form-feedback${formError ? ' is-error' : ''}${submitStatus ? ' is-success' : ''}`}
                role={formError ? 'alert' : 'status'}
                aria-live="polite"
              >
                {formError || submitStatus || '\u00a0'}
              </p>
              <button className="submit-button" type="submit" disabled={isSaving}>
                <span className="gift-button-icon"><GiftPlusMark /></span>
                <span>{isSaving ? 'Wrapping your wish…' : 'Add your gift'}</span>
              </button>
            </form>
            <p className="privacy-note">Your message will be visible to anyone with this tree link.</p>
          </aside>
        </section>

        <section className="gifts-section" aria-labelledby="gifts-title">
          <div className="gifts-heading">
            <div>
              <h2 id="gifts-title">Gifts on the tree</h2>
              <p>A collection of wishes from the people who make this season special.</p>
            </div>
            {isLoading && <span className="loading-label" role="status">Gathering your gifts…</span>}
          </div>
          {messages.length > 0 ? (
            <ol className="gift-list">
              {messages.map((gift, index) => (
                <li className="gift-list-item" key={gift.id}>
                  <button
                    className="gift-list-button"
                    type="button"
                    onClick={() => setSelectedGift(gift)}
                    aria-label={`Read gift ${index + 1} from ${gift.sender || 'a guest'}`}
                  >
                    <span className={`gift-swatch gift-swatch-${index % 4}`} aria-hidden="true">
                      <span />
                    </span>
                    <span className="gift-list-copy">
                      <span className="gift-list-excerpt">{gift.message}</span>
                      <span className="gift-list-sender">{gift.sender || 'A guest'}{formatDate(gift.createdAt) ? ` · ${formatDate(gift.createdAt)}` : ''}</span>
                    </span>
                    <span className="gift-list-arrow" aria-hidden="true">Read</span>
                  </button>
                </li>
              ))}
            </ol>
          ) : (
            <div className="gift-list-empty">
              {isLoading ? 'Your gifts will appear here.' : 'The first wish is yours to leave.'}
            </div>
          )}
        </section>
      </main>

      <footer className="site-footer">
        <span className="footer-tree"><TreeMark /></span>
        <span>Made a little brighter, one wish at a time.</span>
      </footer>

      {selectedGift && (
        <div
          className="dialog-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSelectedGift(null);
          }}
        >
          <section
            className="message-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="dialog-title"
            aria-describedby="dialog-message"
          >
            <button
              className="dialog-close"
              type="button"
              ref={dialogCloseButton}
              onClick={() => setSelectedGift(null)}
              aria-label="Close message"
            >
              <CloseMark />
            </button>
            <span className="dialog-gift-mark" aria-hidden="true"><TreeMark /></span>
            <h2 id="dialog-title">A wish for you</h2>
            <p id="dialog-message" className="dialog-message">{selectedGift.message}</p>
            <p className="dialog-sender">With warmth, {selectedGift.sender || 'a guest'}</p>
            <p className="dialog-date">{formatDate(selectedGift.createdAt)}</p>
          </section>
        </div>
      )}
    </div>
  );
}

export default App;
