import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

// 🔹 Твой проект Supabase
const SUPABASE_URL = "https://terdhlbmfaucooqnvoqc.supabase.co";
const SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRlcmRobGJtZmF1Y29vcW52b3FjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTYwNDc0MzksImV4cCI6MjA3MTYyMzQzOX0.4BI3RIAgZsV4Tte297UWiMSVP5k4X30NMNZfd9utx90";
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

const authDiv = document.getElementById("auth");
const chatScreen = document.getElementById("chat-screen");
const chatBox = document.getElementById("chat");
const input = document.getElementById("message-input");
const sendBtn = document.getElementById("send-btn");

let currentUser = null;

// Проверка сессии
async function checkUser() {
  const { data } = await supabase.auth.getSession();
  if (data.session) {
    currentUser = data.session.user;
    showChat();
  } else {
    authDiv.style.display = "flex";
  }
}

// Вход или регистрация
document.getElementById("auth-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const email = document.getElementById("email").value;
  const password = document.getElementById("password").value;

  let { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    // если аккаунта нет → регистрируем
    let { data: signupData, error: signupError } = await supabase.auth.signUp({ email, password });
    if (signupError) return alert("Ошибка: " + signupError.message);
    currentUser = signupData.user;
  } else {
    currentUser = data.user;
  }
  showChat();
});

function showChat() {
  authDiv.style.display = "none";
  chatScreen.style.display = "flex";
  loadMessages();
  subscribeMessages();
}

// Загрузка сообщений
async function loadMessages() {
  let { data, error } = await supabase
    .from("messages")
    .select("*")
    .order("created_at", { ascending: true });
  if (!error) {
    chatBox.innerHTML = "";
    data.forEach(renderMessage);
    chatBox.scrollTop = chatBox.scrollHeight;
  }
}

// Отправка сообщения
async function sendMessage(text) {
  if (!text.trim()) return;
  let { error } = await supabase.from("messages").insert([{ content: text, user_id: currentUser.id }]);
  if (error) alert("Ошибка: " + error.message);
}

sendBtn.onclick = () => {
  sendMessage(input.value);
  input.value = "";
};

// Рендер сообщения
function renderMessage(msg) {
  const div = document.createElement("div");
  div.className = "message " + (msg.user_id === currentUser.id ? "me" : "other");
  div.textContent = msg.content;
  chatBox.appendChild(div);
  chatBox.scrollTop = chatBox.scrollHeight;
}

// Реалтайм подписка
function subscribeMessages() {
  supabase
    .channel("public:messages")
    .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages" }, (payload) => {
      renderMessage(payload.new);
    })
    .subscribe();
}

checkUser();
