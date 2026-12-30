import React, { useState, useEffect, useRef, useCallback } from 'react';
import { MessageSquare, Send, ArrowLeft, ShieldAlert, WifiOff, MapPin, Home, Loader2, MoreVertical, Flag, Trash2, Check, X } from 'lucide-react';
import { io } from 'socket.io-client';
import { chatService, getSocketUrl } from '../services/chatService.js';

const FALLBACK_IMAGE = 'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=800&q=80';

const REPORT_REASONS = [
  'Abusive or offensive language',
  'Harassment',
  'Scam/Fraud/Suspicious behavior',
  'Spam',
  'Inappropriate content',
  'Other'
];

const formatTime = (value) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

const formatListTime = (value) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';

  const now = new Date();
  const sameDay = date.toDateString() === now.toDateString();
  if (sameDay) return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  return date.toLocaleDateString([], { day: 'numeric', month: 'short' });
};

export default function InboxPage({ user, routeParams, navigateTo, onUnreadChange }) {
  const [conversations, setConversations] = useState([]);
  const [selectedId, setSelectedId] = useState(routeParams?.conversationId || null);
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState('');
  const [loadingList, setLoadingList] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [socketConnected, setSocketConnected] = useState(false);
  const [showListOnMobile, setShowListOnMobile] = useState(!routeParams?.conversationId && !routeParams?.propertyId);

  // Chat actions (Delete Chat / Report User)
  const [menuOpen, setMenuOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [reportDescription, setReportDescription] = useState('');
  const [reporting, setReporting] = useState(false);
  const [reportSuccess, setReportSuccess] = useState('');
  const [reportError, setReportError] = useState('');
  const reportedIdsRef = useRef(new Set());

  const socketRef = useRef(null);
  const messagesEndRef = useRef(null);
  const openedPropertyRef = useRef(false);
  const selectedIdRef = useRef(selectedId);
  const unreadCallbackRef = useRef(onUnreadChange);

  useEffect(() => {
    unreadCallbackRef.current = onUnreadChange;
  }, [onUnreadChange]);

  const currentUserId = user?.userId;
  const currentUserIdRef = useRef(currentUserId);

  useEffect(() => {
    currentUserIdRef.current = currentUserId;
  }, [currentUserId]);

  // Messages are de-duplicated by _id, so an HTTP response and its realtime
  // broadcast never render the same message twice.
  const appendMessage = useCallback((message) => {
    setMessages(prev => (prev.some(item => item._id === message._id) ? prev : [...prev, message]));
  }, []);

  // Keeps the conversation list row in sync (preview text, time, unread badge)
  // when a message arrives for the thread that is currently open, so the list
  // never shows a stale "last message".
  const updateConversationPreview = useCallback((message) => {
    if (!message?.conversationId) return;

    setConversations(prev => {
      const target = prev.find(conv => conv._id === message.conversationId);
      if (!target) return prev;

      const isOwnMessage = message.senderId === currentUserIdRef.current;
      const updated = prev.map(conv =>
        conv._id === message.conversationId
          ? {
              ...conv,
              lastMessage: message.message,
              lastMessageAt: message.createdAt,
              unreadCount: isOwnMessage ? conv.unreadCount || 0 : 0
            }
          : conv
      );

      return [...updated].sort(
        (a, b) => new Date(b.lastMessageAt || 0) - new Date(a.lastMessageAt || 0)
      );
    });
  }, []);

  useEffect(() => {
    selectedIdRef.current = selectedId;
  }, [selectedId]);

  const loadConversations = useCallback(async () => {
    try {
      const data = await chatService.getConversations();
      const list = Array.isArray(data) ? data : [];
      setConversations(list);
      return list;
    } catch (err) {
      setError(err.message || 'Could not load your conversations.');
      return [];
    }
  }, []);

  // 1. Initial load: conversation list + socket connection
  useEffect(() => {
    let cancelled = false;

    setLoadingList(true);
    loadConversations().finally(() => {
      if (!cancelled) setLoadingList(false);
    });

    const token = localStorage.getItem('rentnest_token');
    if (token) {
      const socket = io(getSocketUrl(), {
        auth: { token },
        transports: ['websocket', 'polling']
      });
      socketRef.current = socket;

      socket.on('connect', () => setSocketConnected(true));
      socket.on('disconnect', () => setSocketConnected(false));
      socket.on('connect_error', () => setSocketConnected(false));
      socket.on('message:new', (message) => {
        if (!message || cancelled) return;
        if (message.conversationId === selectedIdRef.current) {
          appendMessage(message);
          // The open thread also has to refresh its row in the list
          updateConversationPreview(message);
        } else {
          // A message for another thread: refresh the list and the unread badge
          loadConversations();
          unreadCallbackRef.current?.();
        }
      });
    }

    return () => {
      cancelled = true;
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
    };
  }, [loadConversations]);

  // Deep link: /inbox?propertyId=... (guest clicked Message Owner, then logged in)
  useEffect(() => {
    const propertyId = routeParams?.propertyId;
    if (!propertyId || openedPropertyRef.current || !currentUserId) return;

    openedPropertyRef.current = true;
    (async () => {
      try {
        const data = await chatService.openConversation(propertyId);
        if (data?.conversation?._id) {
          await loadConversations();
          setSelectedId(data.conversation._id);
          setShowListOnMobile(false);
        }
      } catch (err) {
        setError(err.message || 'Could not open the conversation for this property.');
      }
    })();
  }, [routeParams?.propertyId, currentUserId, loadConversations]);

  const selectedConversation = conversations.find(conv => conv._id === selectedId) || null;

  // 2. Load messages of the selected conversation, join its room, mark it read
  useEffect(() => {
    if (!selectedId) {
      setMessages([]);
      return;
    }

    let cancelled = false;
    setLoadingMessages(true);
    setError('');

    (async () => {
      try {
        const data = await chatService.getMessages(selectedId);
        if (cancelled) return;

        setMessages(Array.isArray(data?.messages) ? data.messages : []);

        if (data?.conversation) {
          setConversations(prev => {
            const others = prev.filter(conv => conv._id !== data.conversation._id);
            return [data.conversation, ...others];
          });
        }

        if (socketRef.current) {
          socketRef.current.emit('join-conversation', selectedId);
        }

        // Opening the thread cleared this participant's unread counter
        unreadCallbackRef.current?.();
      } catch (err) {
        if (!cancelled) {
          setError(err.message || 'Could not load messages for this conversation.');
          setMessages([]);
        }
      } finally {
        if (!cancelled) setLoadingMessages(false);
      }
    })();

    return () => {
      cancelled = true;
      if (socketRef.current) {
        socketRef.current.emit('leave-conversation', selectedId);
      }
    };
  }, [selectedId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ block: 'end' });
  }, [messages, loadingMessages]);

  const handleSelectConversation = (conversationId) => {
    setError('');
    if (conversationId === selectedId) {
      setShowListOnMobile(false);
      return;
    }

    if (socketRef.current && selectedId) {
      socketRef.current.emit('leave-conversation', selectedId);
    }
    setSelectedId(conversationId);
    setShowListOnMobile(false);
  };

  const handleSend = async (e) => {
    e.preventDefault();
    const text = draft.trim();

    if (!text || !selectedId || sending) return;

    setSending(true);
    setError('');
    try {
      const data = await chatService.sendMessage(selectedId, text);
      if (data?.data) {
        appendMessage(data.data);
        updateConversationPreview(data.data);
      }
      setDraft('');
      loadConversations();
    } catch (err) {
      setError(err.message || 'Your message could not be sent. Please try again.');
    } finally {
      setSending(false);
    }
  };

  // Close the overflow menu on any outside click / Escape.
  useEffect(() => {
    if (!menuOpen) return undefined;

    const close = () => setMenuOpen(false);
    document.addEventListener('click', close);
    document.addEventListener('keydown', close);
    return () => {
      document.removeEventListener('click', close);
      document.removeEventListener('keydown', close);
    };
  }, [menuOpen]);

  const handleDeleteChat = async () => {
    if (!selectedId || deleting) return;

    setDeleting(true);
    setError('');
    try {
      await chatService.deleteConversation(selectedId);
      // The thread is only hidden for this user; the server keeps the
      // conversation and its messages for the other participant.
      setConversations(prev => prev.filter(conv => conv._id !== selectedId));
      setMessages([]);
      setSelectedId(null);
      setShowListOnMobile(true);
      setMenuOpen(false);
      unreadCallbackRef.current?.();
    } catch (err) {
      setError(err.message || 'This chat could not be removed. Please try again.');
    } finally {
      setDeleting(false);
    }
  };

  const openReportModal = () => {
    setMenuOpen(false);
    setReportSuccess('');
    setReportError('');
    setReportReason('');
    setReportDescription('');
    setShowReportModal(true);
  };

  const handleSubmitReport = async (e) => {
    e.preventDefault();
    if (!selectedId || !reportReason || reporting) return;

    setReporting(true);
    setReportError('');
    try {
      await chatService.reportUser(selectedId, {
        reason: reportReason,
        description: reportDescription.trim()
      });
      reportedIdsRef.current = new Set(reportedIdsRef.current).add(selectedId);
      setReportSuccess('Report submitted. Our team will review this conversation.');
    } catch (err) {
      setReportError(err.message || 'Your report could not be submitted. Please try again.');
    } finally {
      setReporting(false);
    }
  };

  if (user?.role === 'Admin') {
    return (
      <div className="flex-grow bg-slate-50 py-16 px-4 text-center">
        <div className="max-w-md mx-auto bg-white rounded-3xl border border-slate-100 shadow-sm p-10 space-y-3">
          <ShieldAlert className="h-10 w-10 text-orange-400 mx-auto" />
          <h2 className="text-lg font-bold text-slate-800">Inbox is for Customers and Owners</h2>
          <p className="text-sm text-slate-500">Administrator accounts do not take part in property conversations.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-grow bg-slate-50 py-6 px-3 sm:px-6 lg:px-8" id="inbox-page">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
            <MessageSquare className="h-6 w-6 text-orange-500" />
            Inbox
          </h1>
          {!socketConnected && (
            <span className="text-[11px] font-semibold text-amber-700 bg-amber-50 border border-amber-100 px-2.5 py-1 rounded-full flex items-center gap-1">
              <WifiOff className="h-3 w-3" />
              Live updates offline
            </span>
          )}
        </div>

        <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden grid grid-cols-1 md:grid-cols-3 h-[calc(100vh-13rem)] min-h-[28rem]">
          {/* Conversation list */}
          <aside
            className={`${showListOnMobile ? 'flex' : 'hidden'} md:flex flex-col border-r border-slate-100 bg-slate-50/40`}
          >
            <div className="px-4 py-3 border-b border-slate-100">
              <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Conversations ({conversations.length})
              </p>
            </div>

            <div className="flex-1 overflow-y-auto">
              {loadingList ? (
                <div className="flex justify-center py-10">
                  <Loader2 className="h-6 w-6 animate-spin text-orange-500" />
                </div>
              ) : conversations.length === 0 ? (
                <div className="px-5 py-10 text-center space-y-2">
                  <MessageSquare className="h-8 w-8 text-orange-300 mx-auto" />
                  <p className="text-sm font-bold text-slate-700">No conversations yet</p>
                  <p className="text-xs text-slate-500">
                    Open a property and tap "Message Owner" to start talking.
                  </p>
                  <button
                    onClick={() => navigateTo('property-list')}
                    className="text-xs font-bold text-orange-600 hover:text-orange-700 cursor-pointer"
                  >
                    Browse Properties
                  </button>
                </div>
              ) : (
                conversations.map(conversation => {
                  const isActive = conversation._id === selectedId;
                  const hasUnread = (conversation.unreadCount || 0) > 0;

                  return (
                    <button
                      key={conversation._id}
                      onClick={() => handleSelectConversation(conversation._id)}
                      className={`w-full text-left px-4 py-3 border-b border-slate-100/70 transition cursor-pointer flex gap-3 ${
                        isActive ? 'bg-orange-50/70' : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="w-11 h-11 rounded-xl overflow-hidden shrink-0 border border-slate-100 bg-white">
                        <img
                          src={conversation.property?.images?.[0] || FALLBACK_IMAGE}
                          alt={conversation.property?.title || 'Property'}
                          className="w-full h-full object-cover"
                          referrerPolicy="no-referrer"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm font-bold text-slate-800 truncate">
                            {conversation.otherUser?.name || 'Deleted User'}
                          </p>
                          <span className="text-[10px] text-slate-400 shrink-0">
                            {formatListTime(conversation.lastMessageAt)}
                          </span>
                        </div>
                        <p className="text-[11px] text-orange-600 font-semibold truncate">
                          {conversation.property?.title || 'Deleted Property'}
                        </p>
                        <div className="flex items-center gap-2 mt-0.5">
                          <p className={`text-xs truncate flex-1 ${hasUnread ? 'font-bold text-slate-800' : 'text-slate-500 font-medium'}`}>
                            {conversation.lastMessage || 'No messages yet'}
                          </p>
                          {hasUnread && (
                            <span className="shrink-0 bg-orange-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                              {conversation.unreadCount}
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </aside>

          {/* Selected conversation */}
          <section className={`${showListOnMobile ? 'hidden' : 'flex'} md:flex flex-col min-w-0`}>
            {!selectedConversation ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center px-6 space-y-2">
                <MessageSquare className="h-10 w-10 text-orange-300" />
                <p className="text-sm font-bold text-slate-700">Select a conversation</p>
                <p className="text-xs text-slate-500">
                  Pick a property thread to read and reply to messages.
                </p>
              </div>
            ) : (
              <>
                {/* Conversation header */}
                <div className="px-4 sm:px-5 py-3 border-b border-slate-100 flex items-center gap-3">
                  <button
                    onClick={() => setShowListOnMobile(true)}
                    className="md:hidden text-slate-500 hover:text-orange-600 cursor-pointer"
                    title="Back to conversations"
                  >
                    <ArrowLeft className="h-5 w-5" />
                  </button>
                  <div className="w-11 h-11 rounded-xl overflow-hidden shrink-0 border border-slate-100">
                    <img
                      src={selectedConversation.property?.images?.[0] || FALLBACK_IMAGE}
                      alt={selectedConversation.property?.title || 'Property'}
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-800 truncate">
                      {user.role === 'Customer'
                        ? `Owner: ${selectedConversation.otherUser?.name || 'Deleted User'}`
                        : `Tenant: ${selectedConversation.otherUser?.name || 'Deleted User'}`}
                    </p>
                    <p className="text-xs text-slate-500 font-medium truncate flex items-center gap-1">
                      <Home className="h-3 w-3 text-orange-500 shrink-0" />
                      {selectedConversation.property?.title || 'Deleted Property'}
                    </p>
                    <p className="text-[11px] text-slate-400 flex items-center gap-1 truncate">
                      <MapPin className="h-3 w-3 text-orange-400" />
                      {selectedConversation.property?.city || '—'}
                      {selectedConversation.property?.rent ? ` · ₹${selectedConversation.property.rent.toLocaleString('en-IN')}/mo` : ''}
                    </p>
                  </div>

                  {/* Overflow menu: Delete Chat / Report User */}
                  <div className="ml-auto relative shrink-0">
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); setMenuOpen(open => !open); }}
                      className="p-2 rounded-xl text-slate-400 hover:text-orange-600 hover:bg-orange-50 cursor-pointer"
                      title="Chat options"
                      aria-label="Chat options"
                      id="inbox-more-btn"
                    >
                      <MoreVertical className="h-5 w-5" />
                    </button>

                    {menuOpen && (
                      <div
                        className="absolute right-0 top-11 w-52 bg-white border border-slate-100 rounded-2xl shadow-lg py-1 z-20"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={handleDeleteChat}
                          disabled={deleting}
                          className="w-full text-left px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 flex items-center gap-2 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4 text-slate-400" />
                          {deleting ? 'Removing...' : 'Delete Chat'}
                        </button>
                        <button
                          type="button"
                          onClick={openReportModal}
                          disabled={reportedIdsRef.current.has(selectedConversation._id)}
                          className="w-full text-left px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 flex items-center gap-2 cursor-pointer"
                        >
                          <Flag className="h-4 w-4 text-orange-400" />
                          {reportedIdsRef.current.has(selectedConversation._id) ? 'Reported' : 'Report User'}
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Messages */}
                <div className="flex-1 overflow-y-auto px-4 sm:px-5 py-4 space-y-3 bg-slate-50/30">
                  {loadingMessages ? (
                    <div className="flex justify-center py-8">
                      <Loader2 className="h-6 w-6 animate-spin text-orange-500" />
                    </div>
                  ) : messages.length === 0 ? (
                    <p className="text-center text-xs text-slate-400 font-medium pt-8">
                      No messages in this conversation yet. Say hello to get started.
                    </p>
                  ) : (
                    messages.map(message => {
                      const isMine = message.senderId === currentUserId;

                      return (
                        <div key={message._id} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                          <div
                            className={`max-w-[85%] sm:max-w-[70%] px-3.5 py-2.5 rounded-2xl border text-sm leading-relaxed font-medium ${
                              isMine
                                ? 'bg-orange-500 text-white border-orange-500 rounded-br-md shadow-sm'
                                : 'bg-white text-slate-700 border-slate-100 rounded-bl-md'
                            }`}
                          >
                            <p className="whitespace-pre-wrap break-words">{message.message}</p>
                            <p className={`text-[10px] mt-1 text-right ${isMine ? 'text-orange-100' : 'text-slate-400'}`}>
                              {formatTime(message.createdAt)}
                            </p>
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {/* Composer */}
                <form onSubmit={handleSend} className="px-3 sm:px-4 py-3 border-t border-slate-100 flex items-center gap-2">
                  <input
                    type="text"
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder="Type a message..."
                    maxLength={2000}
                    className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/10 focus:border-orange-500 transition"
                    id="inbox-message-input"
                  />
                  <button
                    type="submit"
                    disabled={sending || !draft.trim()}
                    className="bg-orange-500 hover:bg-orange-600 disabled:bg-orange-300 text-white font-bold px-4 py-2.5 rounded-xl transition cursor-pointer flex items-center gap-1.5 text-sm"
                    id="inbox-send-btn"
                  >
                    <Send className="h-4 w-4" />
                    <span className="hidden sm:inline">{sending ? 'Sending...' : 'Send'}</span>
                  </button>
                </form>
              </>
            )}
          </section>
        </div>

        {error && (
          <div className="mt-4 bg-rose-50 border border-rose-200 text-rose-700 text-sm p-3.5 rounded-xl flex items-start gap-2">
            <ShieldAlert className="h-4 w-4 text-rose-500 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* Report User modal */}
        {showReportModal && (
          <div
            className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center px-4"
            onClick={() => !reporting && setShowReportModal(false)}
          >
            <div
              className="w-full max-w-md bg-white rounded-3xl border border-slate-100 shadow-xl p-6 space-y-4"
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
                    <Flag className="h-5 w-5 text-orange-500" />
                    Report {user.role === 'Customer' ? 'Owner' : 'Tenant'}
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    This chat and its messages stay available to our team for review.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowReportModal(false)}
                  disabled={reporting}
                  className="text-slate-400 hover:text-slate-700 cursor-pointer"
                  aria-label="Close report dialog"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {reportSuccess ? (
                <div className="space-y-4">
                  <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm p-3.5 rounded-xl flex items-start gap-2">
                    <Check className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>{reportSuccess}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowReportModal(false)}
                    className="w-full bg-orange-500 hover:bg-orange-600 text-white font-bold py-2.5 rounded-xl transition cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmitReport} className="space-y-4">
                  <div>
                    <label htmlFor="inbox-report-reason" className="block text-xs font-bold text-slate-600 mb-1.5">
                      Reason
                    </label>
                    <select
                      id="inbox-report-reason"
                      value={reportReason}
                      onChange={(e) => setReportReason(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/10 focus:border-orange-500"
                    >
                      <option value="">Select a reason...</option>
                      {REPORT_REASONS.map(reason => (
                        <option key={reason} value={reason}>{reason}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="inbox-report-description" className="block text-xs font-bold text-slate-600 mb-1.5">
                      Details <span className="font-medium text-slate-400">(optional)</span>
                    </label>
                    <textarea
                      id="inbox-report-description"
                      value={reportDescription}
                      onChange={(e) => setReportDescription(e.target.value)}
                      rows={3}
                      maxLength={1000}
                      placeholder="Tell us what happened..."
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/10 focus:border-orange-500 resize-none"
                    />
                  </div>

                  {reportError && (
                    <div className="bg-rose-50 border border-rose-200 text-rose-700 text-sm p-3 rounded-xl flex items-start gap-2">
                      <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
                      <span>{reportError}</span>
                    </div>
                  )}

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setShowReportModal(false)}
                      disabled={reporting}
                      className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-2.5 rounded-xl transition cursor-pointer disabled:opacity-50"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={reporting || !reportReason}
                      className="flex-1 bg-orange-500 hover:bg-orange-600 disabled:bg-orange-300 text-white font-bold py-2.5 rounded-xl transition cursor-pointer disabled:cursor-not-allowed"
                      id="inbox-report-submit"
                    >
                      {reporting ? 'Submitting...' : 'Submit Report'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        )}

        <p className="mt-3 text-[11px] text-slate-400 text-center font-medium">
          Contact information stays private. Share your phone number or email inside the chat if you want the other
          person to reach you.
        </p>
      </div>
    </div>
  );
}
