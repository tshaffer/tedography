import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type HTMLAttributes,
  type LiHTMLAttributes,
  type TableHTMLAttributes,
  type ThHTMLAttributes,
  type TdHTMLAttributes,
} from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { helpTopics, helpCategoryOrder, type HelpTopic } from '@tedography/shared';
import { askHelpQuestion, type HelpAskCitation } from '../../api/helpApi';
import { useFloatingWindow } from './useFloatingWindow';

const windowStorageKey = 'tedography.helpWindow';

// A floating window with no backdrop, so the app stays usable behind it. It sits
// above the app's dialogs so it can be read while using them.
const windowStyle: CSSProperties = {
  position: 'fixed',
  zIndex: 2050,
  backgroundColor: '#fff',
  border: '1px solid #c8c8c8',
  borderRadius: '12px',
  boxShadow: '0 16px 40px rgba(15, 23, 42, 0.28)',
  boxSizing: 'border-box',
  display: 'flex',
  flexDirection: 'column',
  overflow: 'hidden',
  padding: '12px 14px 16px',
  outline: 'none',
};

const headerStyle: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  marginBottom: '10px',
  cursor: 'move',
  userSelect: 'none',
  // Lets a finger drag the window instead of scrolling the page.
  touchAction: 'none',
};

const resizeHandleStyle: CSSProperties = {
  position: 'absolute',
  right: 0,
  bottom: 0,
  width: '20px',
  height: '20px',
  cursor: 'nwse-resize',
  touchAction: 'none',
  background:
    'linear-gradient(135deg, transparent 50%, #b5b5b5 50%, #b5b5b5 56%, transparent 56%, transparent 68%, #b5b5b5 68%, #b5b5b5 74%, transparent 74%)',
};

const closeButtonStyle: CSSProperties = {
  backgroundColor: '#f4f4f4',
  border: '1px solid #c8c8c8',
  borderRadius: '6px',
  cursor: 'pointer',
  fontSize: '12px',
  padding: '6px 10px',
};

const bodyStyle: CSSProperties = {
  flex: 1,
  minHeight: 0,
  display: 'flex',
  gap: '16px',
  overflow: 'hidden',
};

const sidebarStyle: CSSProperties = {
  width: 'min(210px, 36%)',
  flexShrink: 0,
  display: 'flex',
  flexDirection: 'column',
  minHeight: 0,
};

const searchInputStyle: CSSProperties = {
  minWidth: 0,
  border: '1px solid #c8c8c8',
  borderRadius: '6px',
  padding: '6px 8px',
  fontSize: '12px',
  marginBottom: '10px',
};

const topicListStyle: CSSProperties = {
  overflowY: 'auto',
  minHeight: 0,
};

const categoryLabelStyle: CSSProperties = {
  fontSize: '11px',
  fontWeight: 600,
  color: '#888',
  textTransform: 'uppercase',
  letterSpacing: '0.04em',
  margin: '12px 0 4px',
};

const topicItemStyle: CSSProperties = {
  display: 'block',
  width: '100%',
  textAlign: 'left',
  backgroundColor: 'transparent',
  border: 'none',
  borderRadius: '6px',
  padding: '6px 8px',
  fontSize: '13px',
  cursor: 'pointer',
  color: '#333',
};

const topicItemSelectedStyle: CSSProperties = {
  ...topicItemStyle,
  backgroundColor: '#eef3fb',
  color: '#1a5cc8',
  fontWeight: 600,
};

const mainStyle: CSSProperties = {
  flex: 1,
  minWidth: 0,
  display: 'flex',
  flexDirection: 'column',
  overflowY: 'auto',
  paddingRight: '4px',
};

const askRowStyle: CSSProperties = {
  display: 'flex',
  gap: '8px',
  marginBottom: '12px',
};

const askInputStyle: CSSProperties = {
  flex: 1,
  minWidth: 0,
  border: '1px solid #c8c8c8',
  borderRadius: '6px',
  padding: '8px 10px',
  fontSize: '13px',
};

const askButtonStyle: CSSProperties = {
  backgroundColor: '#1a5cc8',
  color: '#fff',
  border: 'none',
  borderRadius: '6px',
  cursor: 'pointer',
  fontSize: '13px',
  padding: '8px 14px',
};

const askButtonDisabledStyle: CSSProperties = {
  ...askButtonStyle,
  backgroundColor: '#a9c1e8',
  cursor: 'default',
};

const answerBoxStyle: CSSProperties = {
  backgroundColor: '#f6f9fe',
  border: '1px solid #dbe7fa',
  borderRadius: '8px',
  padding: '12px',
  marginBottom: '10px',
  fontSize: '13px',
  lineHeight: 1.5,
};

const questionLabelStyle: CSSProperties = {
  fontSize: '12px',
  fontWeight: 600,
  color: '#555',
  marginBottom: '6px',
};

const conversationStyle: CSSProperties = {
  marginBottom: '16px',
};

const clearConversationButtonStyle: CSSProperties = {
  backgroundColor: 'transparent',
  border: 'none',
  color: '#888',
  fontSize: '11px',
  cursor: 'pointer',
  textDecoration: 'underline',
  padding: 0,
  marginBottom: '10px',
};

const citationChipStyle: CSSProperties = {
  display: 'inline-block',
  backgroundColor: '#fff',
  border: '1px solid #c8d8f2',
  borderRadius: '999px',
  padding: '2px 10px',
  fontSize: '11px',
  cursor: 'pointer',
  color: '#1a5cc8',
  marginRight: '6px',
  marginTop: '8px',
};

const errorTextStyle: CSSProperties = {
  color: '#b3261e',
  fontSize: '12px',
  marginBottom: '12px',
};

const articleTitleStyle: CSSProperties = {
  margin: '0 0 8px',
  fontSize: '17px',
};

const markdownComponents = {
  h1: (props: HTMLAttributes<HTMLHeadingElement>) => <h3 style={{ fontSize: '15px', marginTop: '16px' }} {...props} />,
  h2: (props: HTMLAttributes<HTMLHeadingElement>) => <h3 style={{ fontSize: '15px', marginTop: '16px' }} {...props} />,
  h3: (props: HTMLAttributes<HTMLHeadingElement>) => <h4 style={{ fontSize: '14px', marginTop: '14px' }} {...props} />,
  p: (props: HTMLAttributes<HTMLParagraphElement>) => <p style={{ fontSize: '13px', lineHeight: 1.6, margin: '8px 0' }} {...props} />,
  ul: (props: HTMLAttributes<HTMLUListElement>) => <ul style={{ fontSize: '13px', lineHeight: 1.6, paddingLeft: '20px' }} {...props} />,
  li: (props: LiHTMLAttributes<HTMLLIElement>) => <li style={{ margin: '2px 0' }} {...props} />,
  code: (props: HTMLAttributes<HTMLElement>) => (
    <code style={{ backgroundColor: '#f0f0f0', borderRadius: '4px', padding: '1px 5px', fontSize: '12px' }} {...props} />
  ),
  pre: (props: HTMLAttributes<HTMLPreElement>) => (
    <pre style={{ backgroundColor: '#f0f0f0', borderRadius: '6px', padding: '8px 10px', overflowX: 'auto', lineHeight: 1.5 }} {...props} />
  ),
  table: (props: TableHTMLAttributes<HTMLTableElement>) => (
    <table style={{ borderCollapse: 'collapse', fontSize: '12px', margin: '8px 0', width: '100%' }} {...props} />
  ),
  th: (props: ThHTMLAttributes<HTMLTableCellElement>) => (
    <th style={{ border: '1px solid #ddd', padding: '4px 8px', textAlign: 'left', backgroundColor: '#f7f7f7' }} {...props} />
  ),
  td: (props: TdHTMLAttributes<HTMLTableCellElement>) => (
    <td style={{ border: '1px solid #ddd', padding: '4px 8px', textAlign: 'left' }} {...props} />
  ),
};

interface HelpDialogProps {
  open: boolean;
  onClose: () => void;
  /** When set, the dialog opens directly to this topic instead of the default. */
  initialSlug?: string | null;
}

function topicMatchesQuery(topic: HelpTopic, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return (
    topic.title.toLowerCase().includes(q) ||
    topic.keywords.some((keyword) => keyword.toLowerCase().includes(q))
  );
}

interface HelpConversationTurn {
  question: string;
  answer: string;
  citedSlugs: string[];
  toolUseId: string;
  citations: HelpAskCitation[];
}

export function HelpDialog({ open, onClose, initialSlug }: HelpDialogProps) {
  const [selectedSlug, setSelectedSlug] = useState<string>(initialSlug ?? helpTopics[0]?.slug ?? '');
  const [searchQuery, setSearchQuery] = useState('');
  const [askQuery, setAskQuery] = useState('');
  const [askLoading, setAskLoading] = useState(false);
  const [askError, setAskError] = useState<string | null>(null);
  const [conversation, setConversation] = useState<HelpConversationTurn[]>([]);
  const { rect, dragHandlers } = useFloatingWindow(windowStorageKey);
  const windowRef = useRef<HTMLElement>(null);

  // Typing and scrolling go to Help as soon as it opens.
  useEffect(() => {
    if (open) windowRef.current?.focus({ preventScroll: true });
  }, [open]);

  const filteredTopics = useMemo(
    () => helpTopics.filter((topic) => topicMatchesQuery(topic, searchQuery)),
    [searchQuery]
  );

  const groupedTopics = useMemo(() => {
    const byCategory = new Map<string, HelpTopic[]>();
    for (const topic of filteredTopics) {
      const list = byCategory.get(topic.category) ?? [];
      list.push(topic);
      byCategory.set(topic.category, list);
    }
    for (const list of byCategory.values()) {
      list.sort((a, b) => a.order - b.order);
    }
    return helpCategoryOrder
      .filter((category) => byCategory.has(category))
      .map((category) => ({ category, topics: byCategory.get(category) ?? [] }));
  }, [filteredTopics]);

  const selectedTopic = helpTopics.find((topic) => topic.slug === selectedSlug) ?? null;

  async function handleAsk(): Promise<void> {
    const question = askQuery.trim();
    if (!question) return;
    setAskLoading(true);
    setAskError(null);
    try {
      const result = await askHelpQuestion(
        question,
        conversation.map(({ question: q, answer, citedSlugs, toolUseId }) => ({ question: q, answer, citedSlugs, toolUseId }))
      );
      setConversation((prev) => [
        ...prev,
        {
          question,
          answer: result.answer,
          citedSlugs: result.citedSlugs,
          toolUseId: result.toolUseId,
          citations: result.citations,
        },
      ]);
      setAskQuery('');
    } catch (error) {
      setAskError(error instanceof Error ? error.message : 'Failed to get an answer');
    } finally {
      setAskLoading(false);
    }
  }

  function handleKeyDown(event: ReactKeyboardEvent): void {
    // Keys pressed in Help stay here: the app's shortcuts must not act on photos
    // while it is being read.
    event.stopPropagation();
    if (event.key === 'Escape') onClose();
  }

  if (!open) {
    return null;
  }

  return (
    <section
      ref={windowRef}
      role="dialog"
      aria-label="Help"
      tabIndex={-1}
      onKeyDown={handleKeyDown}
      style={{ ...windowStyle, left: rect.x, top: rect.y, width: rect.width, height: rect.height }}
    >
      <div style={headerStyle} {...dragHandlers('move')}>
        <h2 style={{ margin: 0, fontSize: '18px' }}>Help</h2>
        <button type="button" style={closeButtonStyle} onClick={onClose}>
          Close
        </button>
      </div>
      <div style={bodyStyle}>
        <div style={sidebarStyle}>
          <input
            type="text"
            placeholder="Filter topics…"
            style={searchInputStyle}
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
          />
          <div style={topicListStyle}>
            {groupedTopics.map(({ category, topics }) => (
              <div key={category}>
                <div style={categoryLabelStyle}>{category}</div>
                {topics.map((topic) => (
                  <button
                    key={topic.slug}
                    type="button"
                    style={topic.slug === selectedSlug ? topicItemSelectedStyle : topicItemStyle}
                    onClick={() => setSelectedSlug(topic.slug)}
                  >
                    {topic.title}
                  </button>
                ))}
              </div>
            ))}
            {groupedTopics.length === 0 ? (
              <p style={{ fontSize: '12px', color: '#888' }}>No topics match "{searchQuery}".</p>
            ) : null}
          </div>
        </div>
        <div style={mainStyle}>
          <div style={askRowStyle}>
            <input
              type="text"
              placeholder="Ask a question about Tedography…"
              style={askInputStyle}
              value={askQuery}
              onChange={(event) => setAskQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') void handleAsk();
              }}
            />
            <button
              type="button"
              style={askLoading ? askButtonDisabledStyle : askButtonStyle}
              disabled={askLoading}
              onClick={() => void handleAsk()}
            >
              {askLoading ? 'Asking…' : 'Ask'}
            </button>
          </div>
          {askError ? <p style={errorTextStyle}>{askError}</p> : null}
          {conversation.length > 0 ? (
            <div style={conversationStyle}>
              <button
                type="button"
                style={clearConversationButtonStyle}
                onClick={() => setConversation([])}
              >
                Clear conversation
              </button>
              {conversation.map((turn, index) => (
                <div key={turn.toolUseId ?? index} style={answerBoxStyle}>
                  <div style={questionLabelStyle}>You asked: {turn.question}</div>
                  <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
                    {turn.answer}
                  </ReactMarkdown>
                  {turn.citations.length > 0 ? (
                    <div>
                      {turn.citations.map((citation) => (
                        <button
                          key={citation.slug}
                          type="button"
                          style={citationChipStyle}
                          onClick={() => setSelectedSlug(citation.slug)}
                        >
                          {citation.title}
                        </button>
                      ))}
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          ) : null}
          {selectedTopic ? (
            <article>
              <h3 style={articleTitleStyle}>{selectedTopic.title}</h3>
              <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
                {selectedTopic.body}
              </ReactMarkdown>
            </article>
          ) : null}
        </div>
      </div>
      <div style={resizeHandleStyle} {...dragHandlers('resize')} title="Drag to resize" />
    </section>
  );
}
