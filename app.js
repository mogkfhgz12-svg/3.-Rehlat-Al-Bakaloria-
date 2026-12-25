```javascript
/* ==========================================
   رحلة البكالوريا - التطبيق التفاعلي
   Supabase Platform
========================================== */

const SUPABASE_URL = "https://bqdmppzjzduinzmtbcni.supabase.co";
const SUPABASE_KEY = "sb_publishable_e65-lOTnxbFyYzUeS6vPIw_mdSOToWB";

const db = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY,
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true
    }
  }
);

const $ = id => document.getElementById(id);

let currentUser = null;
let currentProfile = null;
let activePage = "";
let activeExam = null;
let examTimer = null;

const pageNames = {
  subjects: "المواد والدروس",
  exams: "الامتحانات",
  mistakes: "بنك أخطائي",
  chat: "جروب المنصة",
  friends: "الأصدقاء",
  library: "المكتبة",
  leaderboard: "لوحة الأوائل",
  profile: "ملفي الشخصي",
  notifications: "الإشعارات",
  tasks: "تنظيم الوقت"
};

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[c]);
}

function showMessage(message, success = false) {
  const box = $("authMessage");
  if (!box) return;
  box.textContent = message;
  box.style.color = success ? "#00d58a" : "#ff7777";
}

function notify(message) {
  alert(message);
}

function loading(text = "جارٍ التحميل...") {
  return `<div class="content-box"><p>${escapeHTML(text)}</p></div>`;
}

function errorBox(error) {
  return `<div class="content-box"><p style="color:#ff7777">تعذر تحميل البيانات: ${escapeHTML(error?.message || error)}</p></div>`;
}

function render(title, html) {
  $("pageContent").classList.remove("hidden");
  $("pageBody").innerHTML = `
    <h2>${escapeHTML(title)}</h2>
    ${html}
  `;
  $("pageContent").scrollIntoView({
    behavior: "smooth",
    block: "start"
  });
}

function box(title, body) {
  return `
    <div class="content-box" style="margin:12px 0;padding:16px">
      <h3>${escapeHTML(title)}</h3>
      ${body}
    </div>
  `;
}

function button(label, action, extra = "") {
  return `<button type="button" data-action="${escapeHTML(action)}" ${extra}>${escapeHTML(label)}</button>`;
}

async function query(table, columns = "*") {
  const { data, error } = await db.from(table).select(columns);
  if (error) throw error;
  return data || [];
}

/* AUTH */

document.querySelectorAll("[data-auth-tab]").forEach(button => {
  button.addEventListener("click", () => {
    const tab = button.dataset.authTab;

    document.querySelectorAll("[data-auth-tab]").forEach(item => {
      item.classList.toggle("active", item === button);
    });

    $("loginForm").classList.toggle("hidden", tab !== "login");
    $("registerForm").classList.toggle("hidden", tab !== "register");
    showMessage("");
  });
});

$("registerForm").addEventListener("submit", async event => {
  event.preventDefault();

  const submit = event.submitter;
  const fullName = $("registerName").value.trim();
  const email = $("registerEmail").value.trim().toLowerCase();
  const grade = $("registerGrade").value;
  const password = $("registerPassword").value;

  if (!fullName || !email || !grade || password.length < 6) {
    showMessage("أكمل البيانات وتأكد أن كلمة المرور 6 أحرف على الأقل.");
    return;
  }

  submit.disabled = true;
  submit.textContent = "جارٍ إنشاء الحساب...";

  try {
    const { data, error } = await db.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
          grade
        }
      }
    });

    if (error) throw error;

    if (data.session) {
      await loadPlatform(data.user);
    } else {
      showMessage("تم إنشاء الحساب. راجع بريدك لتأكيد الحساب.", true);
    }
  } catch (error) {
    showMessage("تعذر إنشاء الحساب: " + error.message);
  } finally {
    submit.disabled = false;
    submit.textContent = "إنشاء الحساب";
  }
});

$("loginForm").addEventListener("submit", async event => {
  event.preventDefault();

  const submit = event.submitter;
  submit.disabled = true;
  submit.textContent = "جارٍ الدخول...";

  try {
    const { data, error } = await db.auth.signInWithPassword({
      email: $("loginEmail").value.trim().toLowerCase(),
      password: $("loginPassword").value
    });

    if (error) throw error;
    await loadPlatform(data.user);
  } catch (error) {
    showMessage("تعذر تسجيل الدخول: " + error.message);
  } finally {
    submit.disabled = false;
    submit.textContent = "دخول المنصة";
  }
});

/* PROFILE */

async function loadPlatform(user) {
  currentUser = user;

  try {
    let { data, error } = await db
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .maybeSingle();

    if (error) throw error;

    if (!data) {
      const { error: insertError } = await db
        .from("profiles")
        .insert({
          id: user.id,
          full_name: user.user_metadata?.full_name || "طالب",
          grade: user.user_metadata?.grade || "تانية بكالوريا"
        });

      if (insertError) throw insertError;

      const result = await db
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .single();

      if (result.error) throw result.error;
      data = result.data;
    }

    currentProfile = data;

    $("authSection").classList.add("hidden");
    $("mainSection").classList.remove("hidden");
    $("logoutBtn").classList.remove("hidden");

    $("welcomeName").textContent = data.full_name || "الطالب";
    $("welcomeGrade").textContent = data.grade || "";
    $("pointsCount").textContent = data.points ?? 0;
    $("streakCount").textContent = data.streak_days ?? 0;

    const { count } = await db
      .from("results")
      .select("id", { count: "exact", head: true })
      .eq("student_id", user.id);

    $("examCount").textContent = count ?? 0;

    const isOwner = await verifyOwner();

    $("adminPanel").classList.toggle("hidden", !isOwner);

    if (isOwner) {
      $("adminContent").innerHTML = box(
        "لوحة المالك",
        `<p>مرحباً ${escapeHTML(data.full_name)}</p>
         <p>تم التحقق من صلاحية المالك.</p>`
      );
    }

    showMessage("");
  } catch (error) {
    console.error(error);
    showMessage("تعذر تحميل بيانات الحساب: " + error.message);
  }
}

async function verifyOwner() {
  if (!currentUser) return false;

  const { data, error } = await db
    .from("owner_access")
    .select("id")
    .eq("id", currentUser.id)
    .maybeSingle();

  if (error) {
    console.error("Owner verification:", error);
    return false;
  }

  return !!data;
}

/* NAVIGATION */

document.querySelectorAll("[data-page]").forEach(button => {
  button.addEventListener("click", () => openPage(button.dataset.page));
});

async function openPage(page) {
  if (!currentUser || !pageNames[page]) return;

  activePage = page;
  render(pageNames[page], loading());

  try {
    switch (page) {
      case "subjects": return await showSubjects();
      case "exams": return await showExams();
      case "mistakes": return await showMistakes();
      case "chat": return await showChat();
      case "friends": return await showFriends();
      case "library": return await showLibrary();
      case "leaderboard": return await showLeaderboard();
      case "profile": return await showProfile();
      case "notifications": return await showNotifications();
      case "tasks": return await showTasks();
    }
  } catch (error) {
    render(pageNames[page], errorBox(error));
  }
}

/* SUBJECTS */

async function showSubjects() {
  const subjects = await query("subjects");

  if (!subjects.length) {
    return render("المواد والدروس", box("لا توجد مواد", "لم تتم إضافة مواد حتى الآن."));
  }

  render("المواد والدروس", subjects.map(s => `
    <div class="content-box" style="margin:12px 0;padding:16px">
      <h3>${escapeHTML(s.title)}</h3>
      <p>${escapeHTML(s.description || "")}</p>
      ${button("عرض الدروس", "lessons:" + s.id)}
    </div>
  `).join(""));
}

async function showLessons(subjectId) {
  const { data, error } = await db
    .from("lessons")
    .select("*")
    .eq("subject_id", subjectId)
    .order("sort_order");

  if (error) throw error;

  render("دروس المادة", data.length ? data.map(lesson => `
    <div class="content-box" style="margin:12px 0;padding:16px">
      <h3>${escapeHTML(lesson.title)}</h3>
      <p>${escapeHTML(lesson.content || "")}</p>
      ${lesson.video_url ? `<p><a href="${escapeHTML(lesson.video_url)}" target="_blank" rel="noopener">مشاهدة الفيديو</a></p>` : ""}
      ${lesson.pdf_url ? `<p><a href="${escapeHTML(lesson.pdf_url)}" target="_blank" rel="noopener">فتح ملف الدرس</a></p>` : ""}
      ${button("تمت المذاكرة", "progress:" + lesson.id)}
    </div>
  `).join("") : box("لا توجد دروس", "لم تتم إضافة دروس لهذه المادة."));
}

/* EXAMS */

async function showExams() {
  const { data, error } = await db
    .from("exams")
    .select("id,title,total_marks,created_at,is_published")
    .eq("is_published", true)
    .order("created_at", { ascending: false });

  if (error) throw error;

  render("الامتحانات", data.length ? data.map(exam => `
    <div class="content-box" style="margin:12px 0;padding:16px">
      <h3>${escapeHTML(exam.title)}</h3>
      <p>الدرجة النهائية: ${exam.total_marks ?? 0}</p>
      ${button("بدء الامتحان", "exam:" + exam.id)}
    </div>
  `).join("") : box("لا توجد امتحانات", "ستظهر الامتحانات المنشورة هنا."));
}

async function startExam(id) {
  const { data, error } = await db
    .from("questions")
    .select("id,question_text,option_a,option_b,option_c,option_d,marks")
    .eq("exam_id", id);

  if (error) throw error;
  if (!data.length) throw new Error("لا توجد أسئلة في هذا الامتحان.");

  activeExam = { id, questions: data };

  render("الامتحان", `
    <form id="examForm">
      ${data.map((q, i) => `
        <div class="content-box" style="margin:12px 0;padding:16px">
          <h3>السؤال ${i + 1}</h3>
          <p>${escapeHTML(q.question_text)}</p>
          ${["a","b","c","d"].map(letter => `
            <label style="display:block;margin:10px 0">
              <input type="radio" name="q_${q.id}" value="${letter.toUpperCase()}" required>
              ${escapeHTML(q["option_" + letter])}
            </label>
          `).join("")}
        </div>
      `).join("")}
      <button type="submit">تسليم الإجابات</button>
    </form>
    <p id="examMessage" aria-live="polite"></p>
  `);

  $("examForm").addEventListener("submit", async event => {
    event.preventDefault();
    $("examMessage").textContent =
      "نموذج الإجابات جاهز، لكن تسليم الامتحان وحساب الدرجة يحتاجان دالة آمنة في قاعدة البيانات. لم يتم تسجيل درجة غير موثوقة.";
  });
}

/* MISTAKES */

async function showMistakes() {
  const { data, error } = await db
    .from("mistake_bank")
    .select("*")
    .eq("user_id", currentUser.id)
    .order("created_at", { ascending: false });

  if (error) throw error;

  render("بنك أخطائي", `
    <form id="mistakeForm" class="content-box" style="padding:16px">
      <h3>إضافة خطأ جديد</h3>
      <input name="subject" placeholder="اسم المادة" required>
      <textarea name="question" placeholder="السؤال الذي أخطأت فيه" required></textarea>
      <textarea name="answer" placeholder="الإجابة الصحيحة" required></textarea>
      <button type="submit">حفظ الخطأ</button>
    </form>
    ${data.map(item => box(item.subject, `
      <p>${escapeHTML(item.question_text)}</p>
      <p>الإجابة: ${escapeHTML(item.correct_answer)}</p>
    `)).join("")}
  `);

  $("mistakeForm").addEventListener("submit", async event => {
    event.preventDefault();
    const form = event.target;

    const { error } = await db.from("mistake_bank").insert({
      user_id: currentUser.id,
      subject: form.subject.value,
      question_text: form.question.value,
      correct_answer: form.answer.value
    });

    if (error) return notify(error.message);
    await showMistakes();
  });
}

/* CHAT */

async function showChat() {
  const { data, error } = await db
    .from("group_messages")
    .select("*")
    .order("created_at", { ascending: true })
    .limit(100);

  if (error) throw error;

  render("جروب المنصة", `
    <div class="content-box" style="padding:14px">
      <div id="chatMessages" style="max-height:400px;overflow:auto">
        ${data.map(m => `
          <div style="padding:10px;border-bottom:1px solid #294438">
            <strong>${escapeHTML(m.sender_name || "طالب")}</strong>
            <p>${escapeHTML(m.content)}</p>
          </div>
        `).join("")}
      </div>
      <form id="chatForm">
        <input name="message" placeholder="اكتب رسالتك..." required maxlength="1500">
        <button type="submit">إرسال</button>
      </form>
    </div>
  `);

  $("chatForm").addEventListener("submit", async event => {
    event.preventDefault();
    const form = event.target;

    const { error } = await db.from("group_messages").insert({
      user_id: currentUser.id,
      sender_name: currentProfile.full_name,
      sender_role: currentProfile.role,
      content: form.message.value.trim()
    });

    if (error) return notify(error.message);
    await showChat();
  });
}

/* FRIENDS */

async function showFriends() {
  const { data, error } = await db
    .from("friendships")
    .select("*")
    .or(`requester_id.eq.${currentUser.id},addressee_id.eq.${currentUser.id}`)
    .order("created_at", { ascending: false });

  if (error) throw error;

  render("الأصدقاء", `
    <form id="friendForm" class="content-box" style="padding:16px">
      <h3>إرسال طلب صداقة</h3>
      <input name="friendId" placeholder="معرّف حساب الصديق" required>
      <button type="submit">إرسال الطلب</button>
    </form>
    ${data.map(f => box("طلب صداقة", `
      <p>الحالة: ${escapeHTML(f.status)}</p>
      <p>من: ${escapeHTML(f.requester_id)}</p>
      <p>إلى: ${escapeHTML(f.addressee_id)}</p>
    `)).join("")}
  `);

  $("friendForm").addEventListener("submit", async event => {
    event.preventDefault();

    const { error } = await db.from("friendships").insert({
      requester_id: currentUser.id,
      addressee_id: event.target.friendId.value.trim(),
      status: "pending"
    });

    if (error) return notify(error.message);
    await showFriends();
  });
}

/* LIBRARY */

async function showLibrary() {
  const { data, error } = await db
    .from("lessons")
    .select("id,title,pdf_url,content,subject_id")
    .not("pdf_url", "is", null)
    .order("title");

  if (error) throw error;

  render("المكتبة", data.length ? data.map(file => box(file.title, `
    <p>${escapeHTML(file.content || "")}</p>
    <a href="${escapeHTML(file.pdf_url)}" target="_blank" rel="noopener">فتح الملف</a>
  `)).join("") : box("المكتبة فارغة", "ستظهر ملفات الدروس المضافة هنا."));
}

/* LEADERBOARD */

async function showLeaderboard() {
  const { data, error } = await db
    .from("top_10_students")
    .select("*");

  if (error) throw error;

  render("لوحة الأوائل", data.map((student, i) => box(
    `المركز ${i + 1}`,
    `<p>${escapeHTML(student.full_name)}</p>
     <p>النقاط: ${escapeHTML(student.total_score ?? 0)}</p>`
  )).join("") || box("لا توجد نتائج", "ستظهر لوحة الأوائل هنا."));
}

/* PROFILE */

async function showProfile() {
  const { data, error } = await db
    .from("profiles")
    .select("full_name,grade,bio,points,streak_days,avatar_url")
    .eq("id", currentUser.id)
    .single();

  if (error) throw error;

  render("ملفي الشخصي", `
    <form id="profileForm" class="content-box" style="padding:16px">
      <label>الاسم</label>
      <input name="name" value="${escapeHTML(data.full_name)}" required>
      <label>الصف الدراسي</label>
      <input value="${escapeHTML(data.grade)}" disabled>
      <label>نبذة قصيرة</label>
      <textarea name="bio" maxlength="60">${escapeHTML(data.bio || "")}</textarea>
      <p>النقاط: ${data.points ?? 0}</p>
      <p>أيام الاستمرارية: ${data.streak_days ?? 0}</p>
      <button type="submit">حفظ التعديلات</button>
    </form>
  `);

  $("profileForm").addEventListener("submit", async event => {
    event.preventDefault();

    const { error } = await db.from("profiles")
      .update({
        full_name: event.target.name.value.trim(),
        bio: event.target.bio.value.trim()
      })
      .eq("id", currentUser.id);

    if (error) return notify(error.message);
    notify("تم حفظ الملف الشخصي.");
    await loadPlatform(currentUser);
    await showProfile();
  });
}

/* NOTIFICATIONS */

async function showNotifications() {
  const { data, error } = await db
    .from("notifications")
    .select("*")
    .eq("is_published", true)
    .order("created_at", { ascending: false });

  if (error) throw error;

  render("الإشعارات", data.map(item => box(item.title, `
    <p>${escapeHTML(item.message)}</p>
    <small>${escapeHTML(item.created_at)}</small>
  `)).join("") || box("لا توجد إشعارات", "لا توجد إشعارات جديدة."));
}

/* TASKS */

async function showTasks() {
  const { data, error } = await db
    .from("rb_study_tasks")
    .select("*")
    .eq("user_id", currentUser.id)
    .order("due_at", { ascending: true });

  if (error) throw error;

  render("تنظيم الوقت", `
    <form id="taskForm" class="content-box" style="padding:16px">
      <h3>إضافة مهمة</h3>
      <input name="title" placeholder="عنوان المهمة" required>
      <textarea name="description" placeholder="تفاصيل المهمة"></textarea>
      <input name="due" type="datetime-local">
      <button type="submit">إضافة المهمة</button>
    </form>
    ${data.map(task => box(task.title, `
      <p>${escapeHTML(task.description || "")}</p>
      <p>${task.completed ? "مكتملة" : "لم تكتمل"}</p>
      ${button(task.completed ? "إلغاء الإنجاز" : "تم الإنجاز", "task:" + task.id)}
    `)).join("")}
  `);

  $("taskForm").addEventListener("submit", async event => {
    event.preventDefault();
    const form = event.target;

    const { error } = await db.from("rb_study_tasks").insert({
      user_id: currentUser.id,
      title: form.title.value.trim(),
      description: form.description.value.trim(),
      due_at: form.due.value || null
    });

    if (error) return notify(error.message);
    await showTasks();
  });
}

/* ACTIONS */

$("pageBody").addEventListener("click", async event => {
  const action = event.target.dataset.action;
  if (!action) return;

  try {
    if (action.startsWith("lessons:")) {
      await showLessons(action.split(":")[1]);
    } else if (action.startsWith("exam:")) {
      await startExam(action.split(":")[1]);
    } else if (action.startsWith("task:")) {
      const id = action.split(":")[1];

      const { data, error } = await db
        .from("rb_study_tasks")
        .select("completed")
        .eq("id", id)
        .eq("user_id", currentUser.id)
        .single();

      if (error) throw error;

      const result = await db.from("rb_study_tasks")
        .update({ completed: !data.completed })
        .eq("id", id)
        .eq("user_id", currentUser.id);

      if (result.error) throw result.error;
      await showTasks();
    } else if (action.startsWith("progress:")) {
      const id = action.split(":")[1];

      const { error } = await db.from("rb_lesson_progress")
        .upsert({
          user_id: currentUser.id,
          lesson_id: id,
          progress: 100,
          completed: true,
          last_opened_at: new Date().toISOString()
        }, {
          onConflict: "user_id,lesson_id"
        });

      if (error) throw error;
      notify("تم تسجيل إنجاز الدرس.");
    }
  } catch (error) {
    notify(error.message);
  }
});

/* BACK AND LOGOUT */

$("backBtn").addEventListener("click", () => {
  $("pageContent").classList.add("hidden");
  window.scrollTo({ top: 0, behavior: "smooth" });
});

$("notificationBtn").addEventListener("click", () => {
  if (currentUser) openPage("notifications");
  else notify("سجل الدخول أولاً.");
});

$("logoutBtn").addEventListener("click", async () => {
  const { error } = await db.auth.signOut();

  if (error) return notify(error.message);

  currentUser = null;
  currentProfile = null;

  $("mainSection").classList.add("hidden");
  $("authSection").classList.remove("hidden");
  $("logoutBtn").classList.add("hidden");
  $("adminPanel").classList.add("hidden");
  $("pageContent").classList.add("hidden");

  $("loginForm").reset();
  $("registerForm").reset();
  showMessage("تم تسجيل الخروج بنجاح.", true);
});

/* INITIALIZATION */

async function initializePlatform() {
  try {
    const { data, error } = await db.auth.getSession();
    if (error) throw error;

    if (data.session?.user) {
      await loadPlatform(data.session.user);
    }
  } catch (error) {
    showMessage("تعذر الاتصال: " + error.message);
  }
}

db.auth.onAuthStateChange((event, session) => {
  if (event === "SIGNED_OUT") {
    currentUser = null;
    currentProfile = null;
  }
});

initializePlatform();

console.log("رحلة البكالوريا - التطبيق التفاعلي جاهز.");
```
