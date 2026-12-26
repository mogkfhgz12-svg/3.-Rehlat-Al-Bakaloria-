/* =====================================================
   رحلة البكالوريا - التطبيق التفاعلي
   Supabase Platform
===================================================== */

// إعداد الاتصال
const SUPABASE_URL = "https://bqdmppzjzduinzmtbcni.supabase.co";
const SUPABASE_KEY = "sb_publishable_e65-lOTnxbFyYzUeS6vPIw_mdSOToWB";

if (!window.supabase) {
  alert("تعذر تحميل مكتبة Supabase. راجع رابط المكتبة في index.html");
  throw new Error("Supabase library not loaded");
}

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

// أدوات مساعدة
function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

function showMessage(message, success = false) {
  const box = $("authMessage");
  if (!box) return;

  box.textContent = message || "";
  box.style.color = success ? "#00d58a" : "#ff7777";
}

function notify(message) {
  alert(message);
}

function loading(text = "جارٍ التحميل...") {
  return `<div class="content-box"><p>${escapeHTML(text)}</p></div>`;
}

function errorBox(error) {
  return `
    <div class="content-box">
      <p style="color:#ff7777">
        تعذر تحميل البيانات: ${escapeHTML(error?.message || error)}
      </p>
    </div>
  `;
}

function render(title, html) {
  const pageContent = $("pageContent");
  const pageBody = $("pageBody");

  if (!pageContent || !pageBody) return;

  pageContent.classList.remove("hidden");

  pageBody.innerHTML = `
    <h2>${escapeHTML(title)}</h2>
    ${html}
  `;

  pageContent.scrollIntoView({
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
  return `
    <button type="button"
      data-action="${escapeHTML(action)}"
      ${extra}>
      ${escapeHTML(label)}
    </button>
  `;
}

async function query(table, columns = "*") {
  const { data, error } = await db
    .from(table)
    .select(columns);

  if (error) throw error;

  return data || [];
}

/* =====================================================
   AUTH - تسجيل الدخول وإنشاء الحساب
===================================================== */

// التبديل بين تسجيل الدخول وإنشاء الحساب
document.querySelectorAll("[data-auth-tab]").forEach(tabButton => {
  tabButton.addEventListener("click", () => {
    const tab = tabButton.dataset.authTab;

    document.querySelectorAll("[data-auth-tab]").forEach(item => {
      item.classList.toggle("active", item === tabButton);
    });

    $("loginForm").classList.toggle("hidden", tab !== "login");
    $("registerForm").classList.toggle("hidden", tab !== "register");

    showMessage("");
  });
});

// إنشاء حساب
$("registerForm").addEventListener("submit", async event => {
  event.preventDefault();

  const submit = event.submitter ||
    $("registerForm").querySelector('[type="submit"]');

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
          grade: grade
        }
      }
    });

    if (error) throw error;

    if (data.session && data.user) {
      await loadPlatform(data.user);
    } else if (data.user) {
      showMessage(
        "تم إنشاء الحساب بنجاح. راجع بريدك الإلكتروني لتأكيد الحساب.",
        true
      );
    }

  } catch (error) {
    console.error("Register error:", error);
    showMessage("تعذر إنشاء الحساب: " + error.message);

  } finally {
    submit.disabled = false;
    submit.textContent = "إنشاء الحساب";
  }
});

// تسجيل الدخول
$("loginForm").addEventListener("submit", async event => {
  event.preventDefault();

  const submit = event.submitter ||
    $("loginForm").querySelector('[type="submit"]');

  const email = $("loginEmail").value.trim().toLowerCase();
  const password = $("loginPassword").value;

  if (!email || !password) {
    showMessage("اكتب البريد الإلكتروني وكلمة المرور.");
    return;
  }

  submit.disabled = true;
  submit.textContent = "جارٍ الدخول...";

  try {
    const { data, error } = await db.auth.signInWithPassword({
      email,
      password
    });

    if (error) throw error;

    if (!data.user) {
      throw new Error("لم يتم العثور على بيانات الحساب.");
    }

    await loadPlatform(data.user);

  } catch (error) {
    console.error("Login error:", error);
    showMessage("تعذر تسجيل الدخول: " + error.message);

  } finally {
    submit.disabled = false;
    submit.textContent = "دخول المنصة";
  }
});

/* =====================================================
   PROFILE - تحميل بيانات الطالب
===================================================== */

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

    const { count, error: countError } = await db
      .from("results")
      .select("id", { count: "exact", head: true })
      .eq("student_id", user.id);

    if (countError) {
      console.warn("Results count:", countError.message);
    }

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
    console.error("Load platform error:", error);
    showMessage("تعذر تحميل بيانات الحساب: " + error.message);
  }
}

// التحقق من المالك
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
/* =====================================================
   NAVIGATION - التنقل بين أقسام المنصة
===================================================== */

async function openPage(page) {
  activePage = page;

  const pageContent = $("pageContent");
  const pageBody = $("pageBody");

  if (!pageContent || !pageBody) return;

  pageContent.classList.remove("hidden");

  pageBody.innerHTML = loading("جارٍ تحميل القسم...");

  const title = pageNames[page] || "رحلة البكالوريا";

  try {
    switch (page) {
      case "subjects":
        await showSubjects();
        break;

      case "exams":
        await showExams();
        break;

      case "mistakes":
        await showMistakes();
        break;

      case "chat":
        await showChat();
        break;

      case "friends":
        await showFriends();
        break;

      case "library":
        await showLibrary();
        break;

      case "leaderboard":
        await showLeaderboard();
        break;

      case "profile":
        await showProfile();
        break;

      case "notifications":
        await showNotifications();
        break;

      case "tasks":
        await showTasks();
        break;

      default:
        render(title, "<p>هذا القسم غير متاح حالياً.</p>");
    }

  } catch (error) {
    console.error("Open page error:", error);
    pageBody.innerHTML = errorBox(error);
  }
}

// ربط أزرار التنقل
document.querySelectorAll("[data-page]").forEach(item => {
  item.addEventListener("click", () => {
    const page = item.dataset.page;
    if (page) openPage(page);
  });
});

// زر الرجوع
if ($("backBtn")) {
  $("backBtn").addEventListener("click", () => {
    $("pageContent").classList.add("hidden");
    activePage = "";
  });
}

/* =====================================================
   SUBJECTS - المواد الدراسية
===================================================== */

async function showSubjects() {
  const subjects = await query("subjects");

  if (!subjects.length) {
    render("المواد الدراسية", `
      <div class="content-box">
        <p>لا توجد مواد مضافة حتى الآن.</p>
      </div>
    `);
    return;
  }

  const html = subjects.map(subject => `
    <div class="content-box subject-card">
      <h3>${escapeHTML(subject.name)}</h3>
      <p>${escapeHTML(subject.description || "ابدأ مذاكرة المادة الآن")}</p>

      <button
        type="button"
        data-action="open-subject"
        data-id="${escapeHTML(subject.id)}">
        عرض الدروس
      </button>
    </div>
  `).join("");

  render("المواد الدراسية", `
    <div class="cards-grid">
      ${html}
    </div>
  `);
}

// عرض دروس المادة
async function showLessons(subjectId) {
  render("دروس المادة", loading());

  const { data, error } = await db
    .from("lessons")
    .select("*")
    .eq("subject_id", subjectId)
    .order("id", { ascending: true });

  if (error) throw error;

  if (!data || !data.length) {
    render("دروس المادة", `
      <div class="content-box">
        <p>لا توجد دروس مضافة لهذه المادة حتى الآن.</p>
      </div>
    `);
    return;
  }

  const html = data.map(lesson => `
    <div class="content-box">
      <h3>${escapeHTML(lesson.title)}</h3>

      <p>${escapeHTML(lesson.description || "")}</p>

      ${lesson.video_url ? `
        <a href="${escapeHTML(lesson.video_url)}"
           target="_blank"
           rel="noopener">
          مشاهدة الشرح
        </a>
      ` : ""}

      ${lesson.pdf_url ? `
        <a href="${escapeHTML(lesson.pdf_url)}"
           target="_blank"
           rel="noopener">
          تحميل الملزمة
        </a>
      ` : ""}

      ${lesson.content ? `
        <button
          type="button"
          data-action="read-lesson"
          data-id="${escapeHTML(lesson.id)}">
          قراءة الدرس
        </button>
      ` : ""}
    </div>
  `).join("");

  render("دروس المادة", html);
}

// قراءة محتوى الدرس
async function readLesson(lessonId) {
  const { data, error } = await db
    .from("lessons")
    .select("*")
    .eq("id", lessonId)
    .single();

  if (error) throw error;

  render(data.title, `
    <div class="content-box">
      <div style="white-space:pre-wrap;line-height:2">
        ${escapeHTML(data.content || "لا يوجد محتوى لهذا الدرس.")}
      </div>
    </div>
  `);
}

/* =====================================================
   EXAMS - الامتحانات
===================================================== */

async function showExams() {
  const exams = await query("exams");

  if (!exams.length) {
    render("الامتحانات", `
      <div class="content-box">
        <p>لا توجد امتحانات متاحة حالياً.</p>
      </div>
    `);
    return;
  }

  const html = exams.map(exam => `
    <div class="content-box">
      <h3>${escapeHTML(exam.title)}</h3>

      <p>${escapeHTML(exam.description || "اختبر مستواك الدراسي")}</p>

      <p>المدة: ${escapeHTML(exam.duration || "غير محددة")}</p>

      <button
        type="button"
        data-action="start-exam"
        data-id="${escapeHTML(exam.id)}">
        ابدأ الامتحان
      </button>
    </div>
  `).join("");

  render("الامتحانات", html);
}

// فتح الامتحان
async function startExam(examId) {
  const { data: exam, error } = await db
    .from("exams")
    .select("*")
    .eq("id", examId)
    .single();

  if (error) throw error;

  const { data: questions, error: questionsError } = await db
    .from("questions")
    .select("*")
    .eq("exam_id", examId);

  if (questionsError) throw questionsError;

  if (!questions || !questions.length) {
    notify("لا توجد أسئلة داخل هذا الامتحان.");
    return;
  }

  activeExam = {
    exam,
    questions,
    answers: {}
  };

  renderExamQuestion(0);
}

// عرض سؤال
function renderExamQuestion(index) {
  if (!activeExam) return;

  const question = activeExam.questions[index];

  if (!question) {
    finishExam();
    return;
  }

  const options = [
    question.option_a,
    question.option_b,
    question.option_c,
    question.option_d
  ];

  const html = `
    <div class="content-box">
      <h3>${escapeHTML(activeExam.exam.title)}</h3>

      <p>
        السؤال ${index + 1} من ${activeExam.questions.length}
      </p>

      <h3>${escapeHTML(question.question_text || question.question || "")}</h3>

      <div class="exam-options">
        ${options.map((option, i) => `
          <label style="display:block;margin:12px 0">
            <input
              type="radio"
              name="examAnswer"
              value="${i}"
              ${activeExam.answers[question.id] === i ? "checked" : ""}>
            ${escapeHTML(option || "")}
          </label>
        `).join("")}
      </div>

      <button
        type="button"
        data-action="save-answer"
        data-index="${index}">
        ${index === activeExam.questions.length - 1
          ? "إنهاء الامتحان"
          : "السؤال التالي"}
      </button>
    </div>
  `;

  render("الامتحان", html);
}

// حفظ الإجابة والانتقال
function saveAnswer(index) {
  const question = activeExam.questions[index];

  const selected = document.querySelector(
    'input[name="examAnswer"]:checked'
  );

  if (selected) {
    activeExam.answers[question.id] = Number(selected.value);
  }

  if (index + 1 < activeExam.questions.length) {
    renderExamQuestion(index + 1);
  } else {
    finishExam();
  }
}

// إنهاء عرض الأسئلة
function finishExam() {
  if (!activeExam) return;

  render("انتهى عرض الأسئلة", `
    <div class="content-box">
      <h3>انتهيت من الإجابة عن الأسئلة المعروضة.</h3>
      <p>
        حفظ الإجابات والتصحيح النهائي يحتاجان إلى إعداد
        نظام تسليم النتائج في قاعدة البيانات.
      </p>
    </div>
  `);

  activeExam = null;
}

/* =====================================================
   MISTAKES - بنك الأخطاء
===================================================== */

async function showMistakes() {
  const { data, error } = await db
    .from("mistake_bank")
    .select("*")
    .eq("student_id", currentUser.id)
    .order("id", { ascending: false });

  if (error) throw error;

  if (!data || !data.length) {
    render("بنك أخطائي", `
      <div class="content-box">
        <p>لم تسجل أخطاء حتى الآن.</p>
      </div>
    `);
    return;
  }

  const html = data.map(item => `
    <div class="content-box">
      <h3>${escapeHTML(item.question || item.title || "سؤال")}</h3>
      <p>${escapeHTML(item.correct_answer || "")}</p>
    </div>
  `).join("");

  render("بنك أخطائي", html);
}

/* =====================================================
   FRIENDS - الأصدقاء
===================================================== */

async function showFriends() {
  const { data, error } = await db
    .from("friendships")
    .select("*")
    .or(
      `user_id.eq.${currentUser.id},friend_id.eq.${currentUser.id}`
    );

  if (error) throw error;

  if (!data || !data.length) {
    render("الأصدقاء", `
      <div class="content-box">
        <p>لا توجد صداقات مسجلة حتى الآن.</p>
      </div>
    `);
    return;
  }

  const html = data.map(friend => `
    <div class="content-box">
      <p>طلب صداقة</p>
      <p>الحالة: ${escapeHTML(friend.status || "غير محددة")}</p>
    </div>
  `).join("");

  render("الأصدقاء", html);
}

/* =====================================================
   LIBRARY - المكتبة
===================================================== */

async function showLibrary() {
  const { data, error } = await db
    .from("lessons")
    .select("id,title,pdf_url,video_url,description");

  if (error) throw error;

  const items = (data || []).filter(
    item => item.pdf_url || item.video_url
  );

  if (!items.length) {
    render("المكتبة", `
      <div class="content-box">
        <p>لا توجد ملفات أو روابط مضافة للمكتبة حالياً.</p>
      </div>
    `);
    return;
  }

  const html = items.map(item => `
    <div class="content-box">
      <h3>${escapeHTML(item.title)}</h3>

      ${item.pdf_url ? `
        <a href="${escapeHTML(item.pdf_url)}"
           target="_blank"
           rel="noopener">
          فتح ملف PDF
        </a>
      ` : ""}

      ${item.video_url ? `
        <a href="${escapeHTML(item.video_url)}"
           target="_blank"
           rel="noopener">
          مشاهدة الفيديو
        </a>
      ` : ""}
    </div>
  `).join("");

  render("المكتبة", html);
}

/* =====================================================
   LEADERBOARD - لوحة الأوائل
===================================================== */

async function showLeaderboard() {
  const { data, error } = await db
    .from("profiles")
    .select("full_name,grade,points")
    .order("points", { ascending: false })
    .limit(50);

  if (error) throw error;

  if (!data || !data.length) {
    render("لوحة الأوائل", `
      <div class="content-box">
        <p>لا توجد نتائج متاحة حالياً.</p>
      </div>
    `);
    return;
  }

  const html = data.map((student, index) => `
    <div class="content-box">
      <h3>المركز ${index + 1}</h3>
      <p>${escapeHTML(student.full_name)}</p>
      <p>${escapeHTML(student.grade || "")}</p>
      <strong>${Number(student.points || 0)} نقطة</strong>
    </div>
  `).join("");

  render("لوحة الأوائل", html);
}

/* =====================================================
   PROFILE - الملف الشخصي
===================================================== */

async function showProfile() {
  const { data, error } = await db
    .from("profiles")
    .select("*")
    .eq("id", currentUser.id)
    .single();

  if (error) throw error;

  render("ملفي الشخصي", `
    <div class="content-box">
      <h3>${escapeHTML(data.full_name || "")}</h3>
      <p>البريد الإلكتروني: ${escapeHTML(currentUser.email)}</p>
      <p>الصف الدراسي: ${escapeHTML(data.grade || "")}</p>
      <p>النقاط: ${Number(data.points || 0)}</p>
      <p>أيام الاستمرار: ${Number(data.streak_days || 0)}</p>

      <label>الاسم</label>
      <input id="editFullName"
        value="${escapeHTML(data.full_name || "")}">

      <label>نبذة عني</label>
      <textarea id="editBio">${escapeHTML(data.bio || "")}</textarea>

      <button type="button" data-action="save-profile">
        حفظ التعديلات
      </button>
    </div>
  `);
}

async function saveProfile() {
  const fullName = $("editFullName")?.value.trim();
  const bio = $("editBio")?.value.trim();

  if (!fullName) {
    notify("اكتب اسمك أولاً.");
    return;
  }

  const { error } = await db
    .from("profiles")
    .update({
      full_name: fullName,
      bio: bio
    })
    .eq("id", currentUser.id);

  if (error) throw error;

  currentProfile.full_name = fullName;
  currentProfile.bio = bio;

  $("welcomeName").textContent = fullName;

  notify("تم حفظ بيانات الملف الشخصي.");
}

/* =====================================================
   NOTIFICATIONS - الإشعارات
===================================================== */

async function showNotifications() {
  const { data, error } = await db
    .from("notifications")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) throw error;

  if (!data || !data.length) {
    render("الإشعارات", `
      <div class="content-box">
        <p>لا توجد إشعارات حالياً.</p>
      </div>
    `);
    return;
  }

  const html = data.map(item => `
    <div class="content-box">
      <h3>${escapeHTML(item.title)}</h3>
      <p>${escapeHTML(item.message)}</p>
      <small>${escapeHTML(item.created_at || "")}</small>
    </div>
  `).join("");

  render("الإشعارات", html);
}

/* =====================================================
   TASKS - تنظيم الوقت
===================================================== */

async function showTasks() {
  const { data, error } = await db
    .from("app_settings")
    .select("*")
    .limit(20);

  if (error) throw error;

  render("تنظيم الوقت", `
    <div class="content-box">
      <h3>خطتك الدراسية</h3>

      <p>نظم وقتك وابدأ بإنجاز أهدافك اليومية.</p>

      <input id="newTaskTitle"
        type="text"
        placeholder="اكتب المهمة الجديدة">

      <button type="button" data-action="add-task">
        إضافة المهمة
      </button>

      <div id="tasksList"></div>
    </div>
  `);

  await loadTasks();
}

async function loadTasks() {
  const { data, error } = await db
    .from("notifications")
    .select("*")
    .eq("user_id", currentUser.id)
    .eq("type", "task")
    .order("created_at", { ascending: false });

  if (error) throw error;

  const container = $("tasksList");
  if (!container) return;

  container.innerHTML = (data || []).map(task => `
    <div class="content-box">
      ${escapeHTML(task.title)}
      <p>${escapeHTML(task.message || "")}</p>
    </div>
  `).join("") || "<p>لا توجد مهام حتى الآن.</p>";
}

async function addTask() {
  const input = $("newTaskTitle");
  const title = input?.value.trim();

  if (!title) {
    notify("اكتب اسم المهمة.");
    return;
  }

  const { error } = await db
    .from("notifications")
    .insert({
      user_id: currentUser.id,
      title: title,
      message: "",
      type: "task"
    });

  if (error) throw error;

  input.value = "";
  await loadTasks();

  notify("تمت إضافة المهمة.");
}
/* =====================================================
   GROUP CHAT - نظام الجروبات
   rb_chat_groups
   rb_chat_group_members
   rb_chat_group_messages
===================================================== */

let activeGroupId = null;
let groupRealtimeChannel = null;

// عرض الجروبات
async function showChat() {
  activeGroupId = null;
  await removeGroupRealtime();

  const { data: groups, error } = await db
    .from("rb_chat_groups")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) throw error;

  const isOwner = await verifyOwner();

  const createGroupHTML = isOwner ? `
    <div class="content-box">
      <h3>إنشاء جروب جديد</h3>

      <input id="newGroupName"
        type="text"
        placeholder="اسم الجروب">

      <textarea id="newGroupDescription"
        placeholder="وصف الجروب"></textarea>

      <button type="button" data-action="create-group">
        إنشاء الجروب
      </button>
    </div>
  ` : "";

  const groupsHTML = (groups || []).map(group => `
    <div class="content-box">
      <h3>${escapeHTML(group.name)}</h3>

      <p>${escapeHTML(group.description || "")}</p>

      <button
        type="button"
        data-action="enter-group"
        data-id="${escapeHTML(group.id)}">
        دخول الجروب
      </button>

      ${isOwner ? `
        <button
          type="button"
          data-action="delete-group"
          data-id="${escapeHTML(group.id)}">
          حذف الجروب
        </button>
      ` : ""}
    </div>
  `).join("");

  render("الجروبات والمناقشات", `
    ${createGroupHTML}
    <div>
      ${groupsHTML || "<p>لا توجد جروبات حالياً.</p>"}
    </div>
  `);
}

// إنشاء جروب - المالك فقط
async function createGroup() {
  if (!(await verifyOwner())) {
    notify("إنشاء الجروبات متاح للمالك فقط.");
    return;
  }

  const name = $("newGroupName")?.value.trim();
  const description = $("newGroupDescription")?.value.trim();

  if (!name) {
    notify("اكتب اسم الجروب.");
    return;
  }

  const { data: group, error } = await db
    .from("rb_chat_groups")
    .insert({
      name,
      description,
      created_by: currentUser.id
    })
    .select()
    .single();

  if (error) throw error;

  const { error: memberError } = await db
    .from("rb_chat_group_members")
    .insert({
      group_id: group.id,
      user_id: currentUser.id
    });

  if (memberError) {
    console.error("Owner membership error:", memberError);
  }

  notify("تم إنشاء الجروب.");
  await showChat();
}

// دخول الجروب
async function enterGroup(groupId) {
  const { error: joinError } = await db
    .from("rb_chat_group_members")
    .upsert(
      {
        group_id: groupId,
        user_id: currentUser.id
      },
      {
        onConflict: "group_id,user_id",
        ignoreDuplicates: true
      }
    );

  if (joinError) throw joinError;

  activeGroupId = groupId;

  await removeGroupRealtime();

  const { data: group, error: groupError } = await db
    .from("rb_chat_groups")
    .select("*")
    .eq("id", groupId)
    .single();

  if (groupError) throw groupError;

  render("جروب " + group.name, `
    <div class="content-box">
      <button type="button" data-action="back-groups">
        العودة للجروبات
      </button>

      <div id="groupMessages"
        style="min-height:250px;max-height:400px;overflow-y:auto">
        جارٍ تحميل الرسائل...
      </div>

      <div style="display:flex;gap:8px;margin-top:15px">
        <input id="groupMessageInput"
          type="text"
          placeholder="اكتب رسالتك..."
          style="flex:1">

        <button type="button" data-action="send-group-message">
          إرسال
        </button>
      </div>
    </div>
  `);

  await loadGroupMessages(groupId);
  subscribeGroupMessages(groupId);
}

// تحميل الرسائل
async function loadGroupMessages(groupId) {
  const { data, error } = await db
    .from("rb_chat_group_messages")
    .select("*")
    .eq("group_id", groupId)
    .order("created_at", { ascending: true });

  if (error) throw error;

  await displayGroupMessages(data || []);
}

// عرض الرسائل
async function displayGroupMessages(messages) {
  const container = $("groupMessages");
  if (!container) return;

  const userIds = [
    ...new Set(messages.map(message => message.sender_id))
  ];

  let profiles = [];

  if (userIds.length) {
    const { data, error } = await db
      .from("profiles")
      .select("id,full_name")
      .in("id", userIds);

    if (!error) profiles = data || [];
  }

  container.innerHTML = messages.map(message => {
    const sender = profiles.find(
      profile => profile.id === message.sender_id
    );

    const isMine = message.sender_id === currentUser.id;

    return `
      <div class="content-box"
        style="margin:8px 0;padding:10px;
        ${isMine ? "border-right:3px solid #16e6b0;" : ""}">

        <strong>
          ${escapeHTML(
            isMine
              ? "أنت"
              : sender?.full_name || "طالب"
          )}
        </strong>

        <p style="margin:8px 0">
          ${escapeHTML(message.message || "")}
        </p>

        <small>
          ${escapeHTML(
            message.created_at
              ? new Date(message.created_at).toLocaleString("ar-EG")
              : ""
          )}
        </small>

        ${awaitOwnerDeleteButton(message)}
      </div>
    `;
  }).join("") || "<p>لا توجد رسائل حتى الآن. ابدأ المحادثة.</p>";

  container.scrollTop = container.scrollHeight;
}

function awaitOwnerDeleteButton(message) {
  return `
    <span></span>
  `;
}

// إرسال رسالة
async function sendGroupMessage() {
  if (!activeGroupId) return;

  const input = $("groupMessageInput");
  const message = input?.value.trim();

  if (!message) return;

  const { error } = await db
    .from("rb_chat_group_messages")
    .insert({
      group_id: activeGroupId,
      sender_id: currentUser.id,
      message
    });

  if (error) throw error;

  input.value = "";
}

// تحديث الرسائل مباشرة
function subscribeGroupMessages(groupId) {
  groupRealtimeChannel = db
    .channel("group-" + groupId)
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "rb_chat_group_messages",
        filter: "group_id=eq." + groupId
      },
      async () => {
        if (activeGroupId === groupId) {
          await loadGroupMessages(groupId);
        }
      }
    )
    .subscribe();
}

// إيقاف الاتصال السابق
async function removeGroupRealtime() {
  if (groupRealtimeChannel) {
    await db.removeChannel(groupRealtimeChannel);
    groupRealtimeChannel = null;
  }
}

// حذف جروب - المالك فقط
async function deleteGroup(groupId) {
  if (!(await verifyOwner())) {
    notify("هذه الصلاحية للمالك فقط.");
    return;
  }

  if (!confirm("هل أنت متأكد من حذف هذا الجروب؟")) return;

  const { error } = await db
    .from("rb_chat_groups")
    .delete()
    .eq("id", groupId);

  if (error) throw error;

  notify("تم حذف الجروب.");
  await showChat();
}

/* =====================================================
   ACTION HANDLER - تشغيل أزرار الأقسام
===================================================== */

document.addEventListener("click", async event => {
  const target = event.target.closest("[data-action]");
  if (!target) return;

  const action = target.dataset.action;
  const id = target.dataset.id;
  const index = Number(target.dataset.index);

  try {
    switch (action) {
      case "open-subject":
        await showLessons(id);
        break;

      case "read-lesson":
        await readLesson(id);
        break;

      case "start-exam":
        await startExam(id);
        break;

      case "save-answer":
        saveAnswer(index);
        break;

      case "save-profile":
        await saveProfile();
        break;

      case "add-task":
        await addTask();
        break;

      case "create-group":
        await createGroup();
        break;

      case "enter-group":
        await enterGroup(id);
        break;

      case "delete-group":
        await deleteGroup(id);
        break;

      case "send-group-message":
        await sendGroupMessage();
        break;

      case "back-groups":
        await showChat();
        break;
    }

  } catch (error) {
    console.error("Action error:", error);
    notify("حدث خطأ: " + error.message);
  }
});

/* =====================================================
   LOGOUT - تسجيل الخروج
===================================================== */

if ($("logoutBtn")) {
  $("logoutBtn").addEventListener("click", async () => {
    if (!confirm("هل تريد تسجيل الخروج؟")) return;

    try {
      await removeGroupRealtime();

      const { error } = await db.auth.signOut();

      if (error) throw error;

      currentUser = null;
      currentProfile = null;
      activePage = "";
      activeExam = null;
      activeGroupId = null;

      $("mainSection").classList.add("hidden");
      $("authSection").classList.remove("hidden");

      if ($("pageContent")) {
        $("pageContent").classList.add("hidden");
      }

      showMessage("تم تسجيل الخروج بنجاح.", true);

    } catch (error) {
      console.error("Logout error:", error);
      notify("تعذر تسجيل الخروج: " + error.message);
    }
  });
}

/* =====================================================
   SESSION - استعادة الجلسة عند فتح المنصة
===================================================== */

async function initializePlatform() {
  try {
    const { data, error } = await db.auth.getSession();

    if (error) throw error;

    if (data.session?.user) {
      await loadPlatform(data.session.user);
    } else {
      $("authSection")?.classList.remove("hidden");
      $("mainSection")?.classList.add("hidden");
    }

  } catch (error) {
    console.error("Initialization error:", error);
    showMessage("تعذر الاتصال بالمنصة: " + error.message);
  }
}

// متابعة تغييرات تسجيل الدخول
db.auth.onAuthStateChange((event, session) => {
  if (event === "SIGNED_OUT") {
    currentUser = null;
    currentProfile = null;
  }
});

// تشغيل المنصة
initializePlatform();
