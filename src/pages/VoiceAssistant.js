// ============================================================
// Voice Assistant Page — Krishi Sahayak Kendra
// Farmer-friendly, multilingual AI voice assistant
// ============================================================
import { navigate } from '../router.js';
import { t, getCurrentLang } from '../i18n/index.js';
import { renderNavbar } from '../components/Navbar.js';
import { getCurrentUser } from '../store.js';
import { showToast } from '../components/Toast.js';

const SERVER = '';

const EXAMPLE_QUESTIONS = {
  en: [
    'My tomato leaves are turning yellow. What should I do?',
    'When is the best time to sow wheat in Punjab?',
    'How do I apply fertilizer to cotton crop?',
    'What is the price of onion in market today?',
    'My soil pH is 8.5, what crop should I grow?'
  ],
  hi: [
    'मेरे टमाटर की पत्तियां पीली हो रही हैं, क्या करूं?',
    'पंजाब में गेहूं बोने का सबसे अच्छा समय क्या है?',
    'कपास की फसल में खाद कैसे डालें?',
    'आज बाजार में प्याज का भाव क्या है?',
    'मेरी मिट्टी का pH 8.5 है, कौन सी फसल उगाऊं?'
  ]
};

function getExamples(lang) {
  const base = (lang || 'en').split('-')[0];
  return EXAMPLE_QUESTIONS[base] || EXAMPLE_QUESTIONS.en;
}

export function renderVoiceAssistant() {
  const app = document.getElementById('app');
  app.innerHTML = '';
  app.appendChild(renderNavbar());

  const lang = getCurrentLang();
  const user = getCurrentUser();
  const userId = user?.email || '';

  const page = document.createElement('div');
  page.className = 'voice-page page-enter';

  page.innerHTML = `
    <div class="voice-container">
      <div class="voice-header">
        <div class="voice-header-icon">🤖</div>
        <h1 class="voice-title">${t('aiAssistantTitle')}</h1>
        <p class="voice-subtitle">${t('aiAssistantDesc')}</p>
      </div>

      <div class="voice-main">
        <!-- Chat Area -->
        <div class="voice-chat" id="voice-chat">
          <div class="chat-welcome">
            <div class="chat-bot-avatar">🌾</div>
            <div class="chat-bubble bot">
              <p>${lang === 'hi' || lang?.startsWith('hi')
                ? 'नमस्ते किसान भाई! मैं KrishiBot हूं। खेती, मिट्टी, फसल, रोग या बाजार से जुड़ा कोई भी सवाल पूछें।'
                : 'Hello Farmer! I am KrishiBot. Ask me anything about farming, soil, crops, diseases, or market prices.'}</p>
            </div>
          </div>
        </div>

        <!-- Example Questions -->
        <div class="voice-examples" id="voice-examples">
          <p class="examples-label">${lang === 'hi' ? '💡 उदाहरण प्रश्न:' : '💡 Example Questions:'}</p>
          <div class="examples-grid">
            ${getExamples(lang).map((q, i) =>
              `<button class="example-btn" data-q="${q.replace(/"/g, '&quot;')}" id="example-${i}">${q}</button>`
            ).join('')}
          </div>
        </div>

        <!-- Input Area -->
        <div class="voice-input-area">
          <div class="voice-input-row">
            <button class="mic-btn" id="mic-btn" title="${lang === 'hi' ? 'माइक से बोलें' : 'Speak with mic'}">
              <span class="mic-icon" id="mic-icon">🎤</span>
            </button>
            <div class="voice-text-input-wrap">
              <textarea
                class="voice-text-input"
                id="voice-text-input"
                placeholder="${lang === 'hi' ? 'अपना सवाल यहां लिखें...' : 'Type your question here...'}"
                rows="1"
              ></textarea>
            </div>
            <button class="send-btn" id="send-btn" title="${lang === 'hi' ? 'भेजें' : 'Send'}">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M2 21l21-9L2 3v7l15 2-15 2v7z"/></svg>
            </button>
          </div>
          <div class="voice-status" id="voice-status" style="display:none"></div>
        </div>
      </div>
    </div>
  `;

  app.appendChild(page);

  // State
  let isListening = false;
  let isLoading = false;
  let recognition = null;

  const chat = page.querySelector('#voice-chat');
  const textInput = page.querySelector('#voice-text-input');
  const micBtn = page.querySelector('#mic-btn');
  const micIcon = page.querySelector('#mic-icon');
  const sendBtn = page.querySelector('#send-btn');
  const voiceStatus = page.querySelector('#voice-status');
  const examplesContainer = page.querySelector('#voice-examples');

  // ---- Speech Recognition Setup ----
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (SpeechRecognition) {
    recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = lang === 'hi' ? 'hi-IN' : lang === 'pa' ? 'pa-IN' : lang === 'mr' ? 'mr-IN' : 'en-IN';

    recognition.onresult = (event) => {
      const transcript = Array.from(event.results)
        .map(r => r[0].transcript)
        .join('');
      textInput.value = transcript;
    };

    recognition.onend = () => {
      isListening = false;
      micBtn.classList.remove('listening');
      micIcon.textContent = '🎤';
      voiceStatus.style.display = 'none';
      if (textInput.value.trim()) {
        sendMessage(textInput.value.trim());
      }
    };

    recognition.onerror = (e) => {
      isListening = false;
      micBtn.classList.remove('listening');
      micIcon.textContent = '🎤';
      voiceStatus.style.display = 'none';
      if (e.error === 'not-allowed') {
        showToast(t('cameraAccessDenied') || 'Microphone permission denied. Please type your question.', 'error');
      }
    };
  }

  // ---- Mic Button ----
  micBtn.addEventListener('click', () => {
    if (!SpeechRecognition) {
      showToast('Voice input not supported in this browser. Please type your question.', 'info');
      textInput.focus();
      return;
    }
    if (isListening) {
      recognition.stop();
    } else {
      isListening = true;
      micBtn.classList.add('listening');
      micIcon.textContent = '🔴';
      voiceStatus.style.display = 'block';
      voiceStatus.textContent = lang === 'hi' ? '🎙️ सुन रहा हूं... बोलिए' : '🎙️ Listening... Speak now';
      recognition.start();
    }
  });

  // ---- Send Button ----
  sendBtn.addEventListener('click', () => {
    const q = textInput.value.trim();
    if (q) sendMessage(q);
  });

  textInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      const q = textInput.value.trim();
      if (q) sendMessage(q);
    }
  });

  // ---- Example questions ----
  page.querySelectorAll('.example-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const q = btn.dataset.q;
      textInput.value = q;
      sendMessage(q);
    });
  });

  // ---- Add message to chat ----
  function addMessage(role, content, isLoading_ = false) {
    const msgDiv = document.createElement('div');
    msgDiv.className = `chat-message ${role}`;

    if (role === 'user') {
      msgDiv.innerHTML = `
        <div class="chat-bubble user">${escapeHtml(content)}</div>
        <div class="chat-user-avatar">👤</div>
      `;
    } else {
      msgDiv.innerHTML = `
        <div class="chat-bot-avatar">🌾</div>
        <div class="chat-bubble bot" id="bot-bubble-${Date.now()}">
          ${isLoading_ ? '<div class="chat-loading"><span></span><span></span><span></span></div>' : formatBotResponse(content)}
        </div>
      `;
    }

    chat.appendChild(msgDiv);
    chat.scrollTop = chat.scrollHeight;
    return msgDiv;
  }

  function formatBotResponse(data) {
    if (typeof data === 'string') return `<p>${escapeHtml(data)}</p>`;
    const { answer, keyPoints, whenToCallExpert, relatedTopics } = data;
    let html = `<p class="bot-answer">${escapeHtml(answer || '')}</p>`;
    if (Array.isArray(keyPoints) && keyPoints.length) {
      html += `<ul class="bot-points">${keyPoints.map(p => `<li>${escapeHtml(p)}</li>`).join('')}</ul>`;
    }
    if (whenToCallExpert) {
      html += `<div class="bot-expert-tip">👨‍⚕️ <strong>${lang === 'hi' ? 'विशेषज्ञ कब बुलाएं:' : 'When to call expert:'}</strong> ${escapeHtml(whenToCallExpert)}</div>`;
    }
    return html;
  }

  function escapeHtml(str) {
    return String(str || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  }

  // ---- Text-to-Speech ----
  function speak(text, lang_) {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const utt = new SpeechSynthesisUtterance(text);
    utt.lang = lang_ === 'hi' ? 'hi-IN' : 'en-IN';
    utt.rate = 0.9;
    window.speechSynthesis.speak(utt);
  }

  // ---- Send Message to API ----
  async function sendMessage(query) {
    if (isLoading || !query) return;
    isLoading = true;

    textInput.value = '';
    sendBtn.disabled = true;
    if (examplesContainer) examplesContainer.style.display = 'none';

    addMessage('user', query);
    const loadingMsg = addMessage('bot', '', true);

    try {
      const res = await fetch(`${SERVER}/api/voice/query`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query, lang, userId })
      });

      const json = await res.json();

      // Remove loading
      loadingMsg.remove();

      if (json.success && json.data) {
        addMessage('bot', json.data);
        // Speak the answer
        const answer = json.data?.answer || query;
        speak(answer, lang);
      } else {
        addMessage('bot', { answer: json.message || (lang === 'hi' ? 'माफ करें, जवाब नहीं मिला। दोबारा कोशिश करें।' : 'Sorry, could not get an answer. Please try again.') });
      }
    } catch {
      loadingMsg.remove();
      addMessage('bot', { answer: lang === 'hi' ? 'नेटवर्क की समस्या है। कृपया दोबारा कोशिश करें।' : 'Network error. Please try again.' });
    }

    isLoading = false;
    sendBtn.disabled = false;
    textInput.focus();
  }
}
