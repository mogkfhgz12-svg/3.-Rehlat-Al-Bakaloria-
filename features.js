(function () {
  // التأكد من وجود متغير الاتصال db
  if (typeof db === "undefined") {
    console.error("متغير db غير موجود! تأكد من وضع features.js بعد سكريبت Supabase.");
    return;
  }

  let rbUser = null;
  let rbProfile = null;
  let activeRoom = "owner_main_group"; // الجروب الرسمي للمالك
  let activeFriendId = null;
  let replyToId = null;
  let replyToText = "";
  let lastMsgTime = 0;

  // 1. حقن التنسيقات (CSS) بنفس ألوان منصتك (#08091b, #a78bfa, #f5cf79)
  const style = document.createElement("style");
  style.textContent = `
    #rb-fab-container { position: fixed; bottom: 20px; left: 20px; z-index: 9999; display: flex; flex-direction: column; gap: 10px; font-family: 'Cairo', sans-serif; }
    .rb-fab-btn { background: linear-gradient(135deg, #7c3aed, #a78bfa); color: #fff; border: none; border-radius: 50px; padding: 12px 18px; font-family: 'Cairo', sans-serif; font-weight: 700; font-size: 14px; cursor: pointer; box-shadow: 0 8px 25px rgba(124,58,237,.45); display: flex; align-items: center; gap: 8px; transition: .2s; }
    .rb-fab-btn:hover { transform: translateY(-2px); }
    .rb-fab-gold { background: linear-gradient(135deg, #d97706, #f5cf79); color: #08091b; }
    #rb-modal-overlay { position: fixed; inset: 0; background: rgba(8,9,27,.88); backdrop-filter: blur(8px); z-index: 10000; display: none; justify-content: center; align-items: center; padding: 15px; font-family: 'Cairo', sans-serif; color: #f5f3ff; }
    #rb-modal-box { background: #11132b; border: 1px solid rgba(167,139,250,.3); border-radius: 20px; width: 100%; max-width: 650px; max-height: 88vh; display: flex; flex-direction: column; overflow: hidden; box-shadow: 0 20px 50px rgba(0,0,0,.6); }
    .rb-header { background: #191b3b; padding: 14px 18px; display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid rgba(167,139,250,.2); }
    .rb-tabs { display: flex; gap: 6px; padding: 10px; background: #0d0f24; overflow-x: auto; border-bottom: 1px solid rgba(167,139,250,.15); }
    .rb-tab { background: #191b3b; color: #aaa9c7; border: 1px solid transparent; padding: 7px 13px; border-radius: 10px; cursor: pointer; font-family: 'Cairo', sans-serif; font-size: 13px; font-weight: 600; white-space: nowrap; }
    .rb-tab.active { background: #7c3aed; color: #fff; border-color: #a78bfa; }
    .rb-body { padding: 16px; overflow-y: auto; flex: 1; }
    .rb-card { background: #191b3b; border: 1px solid rgba(167,139,250,.2); border-radius: 14px; padding: 12px; margin-bottom: 10px; }
    .rb-input { width: 100%; background: #08091b; border: 1px solid rgba(167,139,250,.35); color: #f5f3ff; padding: 10px 12px; border-radius: 10px; font-family: 'Cairo', sans-serif; margin-bottom: 8px; box-sizing: border-box; }
    .rb-btn { background: #7c3aed; color: #fff; border: none; padding: 8px 14px; border-radius: 10px; cursor: pointer; font-family: 'Cairo', sans-serif; font-weight: 700; font-size: 13px; }
    .rb-btn-danger { background: #dc2626; }
    .rb-btn-gold { background: #f5cf79; color: #08091b; }
    .rb-msg { background: #191b3b; padding: 10px 12px; border-radius: 12px; margin-bottom: 8px; border-right: 3px solid #7c3aed; position: relative; }
    .rb-msg.admin-msg { border-right-color: #f5cf79; background: rgba(245,207,121,.08); }
    .rb-msg.pinned-msg { border: 1px solid #f5cf79; background: rgba(245,207,121,.12); }
    .rb-avatar { width: 36px; height: 36px; border-radius: 50%; object-fit: cover; border: 2px solid #a78bfa; vertical-align: middle; }
    .rb-react-bar { display: flex; gap: 6px; margin-top: 6px; font-size: 12px; }
    .rb-react-btn { background: #08091b; border: 1px solid rgba(167,139,250,.2); color: #f5f3ff; border-radius: 20px; padding: 2px 8px; cursor: pointer; font-size: 12px; }
  `;
  document.head.appendChild(style);

  // 2. بناء الواجهة العائمة والمودال
  const uiContainer = document.createElement("div");
  uiContainer.innerHTML = `
    <div id="rb-fab-container" style="display:none;">
      <button class="rb-fab-btn rb-fab-gold" onclick="rbOpenHub('top10')">🏆 أوائل المنصة</button>
      <button class="rb-fab-btn" onclick="rbOpenHub('chat')">💬 جروب الطلاب & المجتمع</button>
    </div>

    <div id="rb-modal-overlay">
      <div id="rb-modal-box">
        <div class="rb-header">
          <strong id="rb-modal-title" style="color:#f5cf79; font-size:16px;">✨ مجتمع رحلة البكالوريا</strong>
          <button onclick="document.getElementById('rb-modal-overlay').style.display='none'" style="background:none;border:none;color:#ff7777;font-size:20px;cursor:pointer;">✖</button>
        </div>
        <div class="rb-tabs" id="rb-tabs-bar">
          <button class="rb-tab active" data-tab="chat" onclick="rbSwitchTab('chat')">💬 جروب المالك</button>
          <button class="rb-tab" data-tab="friends" onclick="rbSwitchTab('friends')">🤝 الأصدقاء والخاص</button>
          <button class="rb-tab" data-tab="top10" onclick="rbSwitchTab('top10')">🏆 أوائل الـ 10</button>
          <button class="rb-tab" data-tab="quiz" onclick="rbSwitchTab('quiz')">🧩 اصنع امتحانك</button>
          <button class="rb-tab" data-tab="profile" onclick="rbSwitchTab('profile')">👤 صورتي وحالتي</button>
          <button class="rb-tab" id="rb-admin-tab" style="display:none; color:#f5cf79;" data-tab="admin" onclick="rbSwitchTab('admin')">🛡️ الإدارة</button>
        </div>
        <div class="rb-body" id="rb-tab-content"></div>
      </div>
    </div>
  `;
  document.body.appendChild(uiContainer);

  // 3. تهيئة المستخدم والحضور اليومي
  async function initFeatures() {
    const { data: { user } } = await db.auth.getUser();
    if (!user) return;
    rbUser = user;

    // فحص وضع الصيانة
    const { data: settings } = await db.from("platform_settings").select("*").eq("id", 1).maybeSingle();
    const { data: prof } = await db.from("profiles").select("*").eq("id", user.id).maybeSingle();
    rbProfile = prof;

    if (settings?.maintenance_mode && prof?.role === "student") {
      document.body.innerHTML = `<div style="height:100vh;display:flex;flex-direction:column;justify-content:center;align-items:center;background:#08091b;color:#f5cf79;font-family:'Cairo',sans-serif;text-align:center;padding:20px;"><h1>🛠️ المنصة تحت التحديث الآن</h1><p style="color:#f5f3ff;">نقوم بإضافة شروحات وامتحانات جديدة، سنعود خلال دقائق!</p></div>`;
      return;
    }

    document.getElementById("rb-fab-container").style.display = "flex";
    if (prof?.role === "owner" || prof?.role === "admin") {
      document.getElementById("rb-admin-tab").style.display = "inline-block";
    }

    // تحديث آخر ظهور + نقاط الحضور اليومي
    const today = new Date().toISOString().split("T")[0];
    const lastDay = prof?.last_seen ? prof.last_seen.split("T")[0] : "";
    let updates = { last_seen: new Date().toISOString() };
    if (lastDay !== today) {
      updates.points = (prof?.points || 0) + 10;
      updates.streak_days = (prof?.streak_days || 0) + 1;
    }
    await db.from("profiles").update(updates).eq("id", user.id);

    // تفعيل الاستماع اللحظي للرسائل الجديدة
    db.channel("rb_live_chat")
      .on("postgres_changes", { event: "*", schema: "public", table: "rb_community_messages" }, () => {
        if (document.getElementById("rb-modal-overlay").style.display === "flex" &&
            document.querySelector(".rb-tab.active")?.dataset.tab === "chat") {
          loadChatMessages();
        }
      })
      .subscribe();
  }

  window.rbOpenHub = function (tab) {
    document.getElementById("rb-modal-overlay").style.display = "flex";
    rbSwitchTab(tab);
  };

  window.rbSwitchTab = function (tab) {
    document.querySelectorAll(".rb-tab").forEach(b => b.classList.remove("active"));
    const activeBtn = document.querySelector(`.rb-tab[data-tab="${tab}"]`);
    if (activeBtn) activeBtn.classList.add("active");

    const box = document.getElementById("rb-tab-content");
    if (tab === "chat") renderChatTab(box);
    else if (tab === "friends") renderFriendsTab(box);
    else if (tab === "top10") renderTop10Tab(box);
    else if (tab === "quiz") renderCustomQuizTab(box);
    else if (tab === "profile") renderProfileTab(box);
    else if (tab === "admin") renderAdminTab(box);
  };

  // ================= تبويب 1: جروب المالك =================
  async function renderChatTab(box) {
    activeFriendId = null;
    box.innerHTML = `
      <div style="font-size:12px;color:#f5cf79;margin-bottom:8px;">📢 جروب المنصة الرسمي (يُنظّف تلقائياً كل يوم الساعة 4 فجراً)</div>
      <div id="rb-chat-list" style="max-height:330px;overflow-y:auto;margin-bottom:10px;padding-left:4px;">جاري تحميل الرسائل...</div>
      <div id="rb-reply-preview" style="display:none;background:#191b3b;padding:6px 10px;border-radius:8px;font-size:12px;margin-bottom:6px;justify-content:space-between;">
        <span id="rb-reply-text"></span>
        <button onclick="rbCancelReply()" style="background:none;border:none;color:#ff7777;cursor:pointer;">✖</button>
      </div>
      <div style="display:flex;gap:8px;">
        <input id="rb-msg-input" class="rb-input" style="margin:0;" maxlength="250" placeholder="اكتب رسالتك هنا (حد أقصى 250 حرف)..." />
        <button class="rb-btn" onclick="rbSendMessage()">إرسال</button>
      </div>
    `;
    loadChatMessages();
  }

  window.rbCancelReply = function () {
    replyToId = null;
    replyToText = "";
    document.getElementById("rb-reply-preview").style.display = "none";
  };

  window.rbSetReply = function (id, text) {
    replyToId = id;
    replyToText = text.slice(0, 40);
    const prev = document.getElementById("rb-reply-preview");
    prev.style.display = "flex";
    document.getElementById("rb-reply-text").textContent = "↩️ رد على: " + replyToText + "...";
  };

  async function loadChatMessages() {
    const list = document.getElementById("rb-chat-list");
    if (!list) return;

    let query = db.from("rb_community_messages")
      .select("*, sender:profiles!sender_id(full_name, avatar_url, role)")
