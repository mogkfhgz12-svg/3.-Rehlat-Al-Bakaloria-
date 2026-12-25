(function () {
  if (typeof db === "undefined") {
    console.error("متغير db غير موجود! تأكد من وضع features.js بعد سكريبت Supabase.");
    return;
  }

  let rbUser = null;
  let rbProfile = null;
  let activeFriendId = null;
  let replyToId = null;
  let replyToText = "";
  let lastMsgTime = 0;

  // 1. إضافة التنسيقات بنفس ألوان منصتك
  const style = document.createElement("style");
  style.textContent = [
    "#rb-fab-container { position: fixed; bottom: 20px; left: 20px; z-index: 9999; display: flex; flex-direction: column; gap: 10px; font-family: 'Cairo', sans-serif; }",
    ".rb-fab-btn { background: linear-gradient(135deg, #7c3aed, #a78bfa); color: #fff; border: none; border-radius: 50px; padding: 12px 18px; font-family: 'Cairo', sans-serif; font-weight: 700; font-size: 14px; cursor: pointer; box-shadow: 0 8px 25px rgba(124,58,237,.45); display: flex; align-items: center; gap: 8px; transition: .2s; }",
    ".rb-fab-btn:hover { transform: translateY(-2px); }",
    ".rb-fab-gold { background: linear-gradient(135deg, #d97706, #f5cf79); color: #08091b; }",
    "#rb-modal-overlay { position: fixed; inset: 0; background: rgba(8,9,27,.88); backdrop-filter: blur(8px); z-index: 10000; display: none; justify-content: center; align-items: center; padding: 15px; font-family: 'Cairo', sans-serif; color: #f5f3ff; direction: rtl; }",
    "#rb-modal-box { background: #11132b; border: 1px solid rgba(167,139,250,.3); border-radius: 20px; width: 100%; max-width: 650px; max-height: 88vh; display: flex; flex-direction: column; overflow: hidden; box-shadow: 0 20px 50px rgba(0,0,0,.6); }",
    ".rb-header { background: #191b3b; padding: 14px 18px; display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid rgba(167,139,250,.2); }",
    ".rb-tabs { display: flex; gap: 6px; padding: 10px; background: #0d0f24; overflow-x: auto; border-bottom: 1px solid rgba(167,139,250,.15); }",
    ".rb-tab { background: #191b3b; color: #aaa9c7; border: 1px solid transparent; padding: 7px 13px; border-radius: 10px; cursor: pointer; font-family: 'Cairo', sans-serif; font-size: 13px; font-weight: 600; white-space: nowrap; }",
    ".rb-tab.active { background: #7c3aed; color: #fff; border-color: #a78bfa; }",
    ".rb-body { padding: 16px; overflow-y: auto; flex: 1; }",
    ".rb-card { background: #191b3b; border: 1px solid rgba(167,139,250,.2); border-radius: 14px; padding: 12px; margin-bottom: 10px; }",
    ".rb-input { width: 100%; background: #08091b; border: 1px solid rgba(167,139,250,.35); color: #f5f3ff; padding: 10px 12px; border-radius: 10px; font-family: 'Cairo', sans-serif; margin-bottom: 8px; box-sizing: border-box; }",
    ".rb-btn { background: #7c3aed; color: #fff; border: none; padding: 8px 14px; border-radius: 10px; cursor: pointer; font-family: 'Cairo', sans-serif; font-weight: 700; font-size: 13px; }",
    ".rb-btn-danger { background: #dc2626; }",
    ".rb-btn-gold { background: #f5cf79; color: #08091b; }",
    ".rb-msg { background: #191b3b; padding: 10px 12px; border-radius: 12px; margin-bottom: 8px; border-right: 3px solid #7c3aed; }",
    ".rb-msg.admin-msg { border-right-color: #f5cf79; background: rgba(245,207,121,.08); }",
    ".rb-msg.pinned-msg { border: 1px solid #f5cf79; background: rgba(245,207,121,.12); }",
    ".rb-avatar { width: 32px; height: 32px; border-radius: 50%; object-fit: cover; border: 2px solid #a78bfa; vertical-align: middle; }",
    ".rb-react-bar { display: flex; gap: 6px; margin-top: 6px; flex-wrap: wrap; }",
    ".rb-react-btn { background: #08091b; border: 1px solid rgba(167,139,250,.2); color: #f5f3ff; border-radius: 20px; padding: 2px 8px; cursor: pointer; font-size: 12px; }",
    ".rb-row { display: flex; justify-content: space-between; align-items: center; padding: 8px 0; border-bottom: 1px solid rgba(255,255,255,.08); }"
  ].join("\n");
  document.head.appendChild(style);

  // 2. إنشاء الأزرار العائمة والنافذة الرئيسية
  const fabBox = document.createElement("div");
  fabBox.id = "rb-fab-container";
  fabBox.style.display = "none";

  const top10Fab = document.createElement("button");
  top10Fab.className = "rb-fab-btn rb-fab-gold";
  top10Fab.textContent = "🏆 أوائل المنصة";
  top10Fab.onclick = function () { rbOpenHub("top10"); };

  const chatFab = document.createElement("button");
  chatFab.className = "rb-fab-btn";
  chatFab.textContent = "💬 جروب الطلاب & المجتمع";
  chatFab.onclick = function () { rbOpenHub("chat"); };

  fabBox.appendChild(top10Fab);
  fabBox.appendChild(chatFab);
  document.body.appendChild(fabBox);

  const overlay = document.createElement("div");
  overlay.id = "rb-modal-overlay";

  const modalBox = document.createElement("div");
  modalBox.id = "rb-modal-box";

  const header = document.createElement("div");
  header.className = "rb-header";
  const titleEl = document.createElement("strong");
  titleEl.style.color = "#f5cf79";
  titleEl.style.fontSize = "16px";
  titleEl.textContent = "✨ مجتمع رحلة البكالوريا";
  const closeBtn = document.createElement("button");
  closeBtn.style.cssText = "background:none;border:none;color:#ff7777;font-size:20px;cursor:pointer;";
  closeBtn.textContent = "✖";
  closeBtn.onclick = function () { overlay.style.display = "none"; };
  header.appendChild(titleEl);
  header.appendChild(closeBtn);

  const tabsBar = document.createElement("div");
  tabsBar.className = "rb-tabs";
  const tabsList = [
    { id: "chat", label: "💬 جروب المالك" },
    { id: "friends", label: "🤝 الأصدقاء والخاص" },
    { id: "top10", label: "🏆 أوائل الـ 10" },
    { id: "quiz", label: "🧩 اصنع امتحانك" },
    { id: "profile", label: "👤 صورتي وحالتي" },
    { id: "admin", label: "🛡️ الإدارة", hidden: true }
  ];

  tabsList.forEach(function (t) {
    const btn = document.createElement("button");
    btn.className = "rb-tab" + (t.id === "chat" ? " active" : "");
    btn.dataset.tab = t.id;
    btn.textContent = t.label;
    if (t.hidden) {
      btn.id = "rb-admin-tab";
      btn.style.display = "none";
      btn.style.color = "#f5cf79";
    }
    btn.onclick = function () { rbSwitchTab(t.id); };
    tabsBar.appendChild(btn);
  });

  const bodyBox = document.createElement("div");
  bodyBox.className = "rb-body";
  bodyBox.id = "rb-tab-content";

  modalBox.appendChild(header);
  modalBox.appendChild(tabsBar);
  modalBox.appendChild(bodyBox);
  overlay.appendChild(modalBox);
  document.body.appendChild(overlay);

  // 3. تهيئة البيانات والحضور اليومي
  async function initFeatures() {
    try {
      const authRes = await db.auth.getUser();
      const user = authRes && authRes.data ? authRes.data.user : null;
      if (!user) return;
      rbUser = user;

      const setRes = await db.from("platform_settings").select("*").eq("id", 1).maybeSingle();
      const profRes = await db.from("profiles").select("*").eq("id", user.id).maybeSingle();
      const settings = setRes.data;
      rbProfile = profRes.data;

      if (settings && settings.maintenance_mode && rbProfile && rbProfile.role === "student") {
        document.body.innerHTML = "";
        const mDiv = document.createElement("div");
        mDiv.style.cssText = "height:100vh;display:flex;flex-direction:column;justify-content:center;align-items:center;background:#08091b;color:#f5cf79;font-family:Cairo,sans-serif;text-align:center;padding:20px;";
        mDiv.innerHTML = "<h1>🛠️ المنصة تحت التحديث الآن</h1><p style='color:#f5f3ff;'>نقوم بإضافة شروحات وامتحانات جديدة، سنعود خلال دقائق!</p>";
        document.body.appendChild(mDiv);
        return;
      }

      fabBox.style.display = "flex";
      if (rbProfile && (rbProfile.role === "owner" || rbProfile.role === "admin")) {
        const admTab = document.getElementById("rb-admin-tab");
        if (admTab) admTab.style.display = "inline-block";
      }

      const today = new Date().toISOString().split("T")[0];
      const lastDay = rbProfile && rbProfile.last_seen ? rbProfile.last_seen.split("T")[0] : "";
      const updates = { last_seen: new Date().toISOString() };
      if (lastDay !== today) {
        updates.points = ((rbProfile && rbProfile.points) || 0) + 10;
        updates.streak_days = ((rbProfile && rbProfile.streak_days) || 0) + 1;
      }
      await db.from("profiles").update(updates).eq("id", user.id);

      db.channel("rb_live_chat")
        .on("postgres_changes", { event: "*", schema: "public", table: "rb_community_messages" }, function () {
          const activeTab = document.querySelector(".rb-tab.active");
          if (overlay.style.display === "flex" && activeTab && activeTab.dataset.tab === "chat") {
            loadChatMessages();
          }
        })
        .subscribe();
    } catch (err) {
      console.error("خطأ في features.js:", err);
    }
  }

  window.rbOpenHub = function (tab) {
    overlay.style.display = "flex";
    rbSwitchTab(tab);
  };

  window.rbSwitchTab = function (tab) {
    document.querySelectorAll(".rb-tab").forEach(function (b) { b.classList.remove("active"); });
    const activeBtn = document.querySelector('.rb-tab[data-tab="' + tab + '"]');
    if (activeBtn) activeBtn.classList.add("active");

    bodyBox.innerHTML = "";
    if (tab === "chat") renderChatTab();
    else if (tab === "friends") renderFriendsTab();
    else if (tab === "top10") renderTop10Tab();
    else if (tab === "quiz") renderCustomQuizTab();
    else if (tab === "profile") renderProfileTab();
    else if (tab === "admin") renderAdminTab();
  };

  // ================= 1. جروب المالك =================
  function renderChatTab() {
    activeFriendId = null;
    const note = document.createElement("div");
    note.style.cssText = "font-size:12px;color:#f5cf79;margin-bottom:8px;";
    note.textContent = "📢 جروب المنصة الرسمي (يُنظّف تلقائياً كل يوم الساعة 4 فجراً)";

    const list = document.createElement("div");
    list.id = "rb-chat-list";
    list.style.cssText = "max-height:330px;overflow-y:auto;margin-bottom:10px;padding-left:4px;";
