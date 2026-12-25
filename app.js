/* ==========================================
   رحلة البكالوريا - التطبيق الرئيسي
   Supabase Authentication + Platform
========================================== */

// 1. إعداد الاتصال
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

// 2. عناصر الصفحة
const $ = id => document.getElementById(id);

let currentUser = null;
let currentProfile = null;

// 3. رسائل النظام
function showMessage(message, success = false) {
  const box = $("authMessage");
  if (!box) return;

  box.textContent = message;
  box.style.color = success ? "#00d58a" : "#ff7777";
}

function setLoading(button, loading, text) {
  if (!button) return;

  button.disabled = loading;

  if (loading) {
    button.dataset.oldText = button.textContent;
    button.textContent = "جارٍ التنفيذ...";
  } else {
    button.textContent = text || button.dataset.oldText || "متابعة";
  }
}

// 4. التبديل بين الدخول والتسجيل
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

// 5. إنشاء حساب طالب
$("registerForm").addEventListener("submit", async event => {
  event.preventDefault();

  const button = event.submitter;

  const fullName = $("registerName").value.trim();
  const email = $("registerEmail").value.trim().toLowerCase();
  const grade = $("registerGrade").value;
  const password = $("registerPassword").value;

  if (!fullName || !email || !grade || !password) {
    showMessage("من فضلك أكمل جميع البيانات.");
    return;
  }

  if (password.length < 6) {
    showMessage("كلمة المرور يجب ألا تقل عن 6 أحرف.");
    return;
  }

  setLoading(button, true);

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

    if (data.session) {
      await loadPlatform(data.user);
    } else {
      showMessage(
        "تم إنشاء الحساب. راجع بريدك الإلكتروني لتأكيد الحساب، ثم سجل الدخول.",
        true
      );
    }

  } catch (error) {
    console.error("Registration error:", error);
    showMessage("تعذر إنشاء الحساب: " + error.message);
  } finally {
    setLoading(button, false, "إنشاء الحساب");
  }
});

// 6. تسجيل الدخول
$("loginForm").addEventListener("submit", async event => {
  event.preventDefault();

  const button = event.submitter;

  const email = $("loginEmail").value.trim().toLowerCase();
  const password = $("loginPassword").value;

  setLoading(button, true);

  try {
    const { data, error } = await db.auth.signInWithPassword({
      email,
      password
    });

    if (error) throw error;

    await loadPlatform(data.user);

  } catch (error) {
    console.error("Login error:", error);
    showMessage("تعذر تسجيل الدخول: " + error.message);
  } finally {
    setLoading(button, false, "دخول المنصة");
  }
});

// 7. تحميل بيانات المستخدم
async function loadPlatform(user) {
  if (!user) return;

  currentUser = user;

  showMessage("جارٍ تحميل بيانات حسابك...", true);

  try {
    const { data, error } = await db
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .maybeSingle();

    if (error) {
      throw error;
    }

    if (!data) {
      throw new Error(
        "لم يتم العثور على ملفك في جدول profiles. راجع إعدادات قاعدة البيانات."
      );
    }

    currentProfile = data;

    $("authSection").classList.add("hidden");
    $("mainSection").classList.remove("hidden");
    $("logoutBtn").classList.remove("hidden");

    $("welcomeName").textContent =
      data.full_name || user.user_metadata?.full_name || "الطالب";

    $("welcomeGrade").textContent =
      data.grade || "رحلتك نحو التفوق تبدأ الآن";

    $("pointsCount").textContent = data.points ?? 0;
    $("streakCount").textContent = data.streak ?? 0;
    $("examCount").textContent = data.exam_count ?? 0;

    // صلاحيات العرض فقط، وليست وسيلة حماية.
    // الحماية الفعلية يجب أن تكون في RLS وقاعدة البيانات.
    if (data.role === "OWNER" || data.role === "ADMIN") {
      $("adminPanel").classList.remove("hidden");
      $("adminContent").innerHTML = `
        <div class="content-box">
          <h3>مرحباً بك في لوحة الإدارة</h3>
          <p>الدور المسجل في قاعدة البيانات: ${escapeHTML(data.role)}</p>
          <p>سيتم توصيل أدوات الإدارة بعد إعداد صلاحيات قاعدة البيانات.</p>
        </div>
      `;
    } else {
      $("adminPanel").classList.add("hidden");
    }

    showMessage("");

  } catch (error) {
    console.error("Profile error:", error);

    showMessage(
      "تم تسجيل الدخول، لكن تعذر تحميل الملف الشخصي: " + error.message
    );
  }
}

// 8. حماية النصوص عند عرضها
function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

// 9. تسجيل الخروج
$("logoutBtn").addEventListener("click", async () => {
  const { error } = await db.auth.signOut();

  if (error) {
    alert("تعذر تسجيل الخروج: " + error.message);
    return;
  }

  currentUser = null;
  currentProfile = null;

  $("mainSection").classList.add("hidden");
  $("authSection").classList.remove("hidden");
  $("logoutBtn").classList.add("hidden");
  $("adminPanel").classList.add("hidden");

  $("loginForm").reset();
  $("registerForm").reset();

  showMessage("تم تسجيل الخروج بنجاح.", true);
});

// 10. التنقل بين أقسام المنصة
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

document.querySelectorAll("[data-page]").forEach(button => {
  button.addEventListener("click", () => {
    openPage(button.dataset.page);
  });
});

function openPage(page) {
  if (!currentUser) return;

  const title = pageNames[page];

  if (!title) return;

  $("pageContent").classList.remove("hidden");

  $("pageBody").innerHTML = `
    <h2>${escapeHTML(title)}</h2>
    <div class="content-box">
      <h3>${escapeHTML(title)}</h3>
      <p>
        هذا القسم تم تجهيزه داخل المنصة.
        سيتم توصيل وظائفه الفعلية بقاعدة البيانات في مرحلة ربط الجداول.
      </p>
    </div>
  `;

  $("pageContent").scrollIntoView({
    behavior: "smooth",
    block: "start"
  });
}

// 11. العودة للرئيسية
$("backBtn").addEventListener("click", () => {
  $("pageContent").classList.add("hidden");

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });
});

// 12. الإشعارات
$("notificationBtn").addEventListener("click", () => {
  if (!currentUser) {
    alert("سجل الدخول أولاً لعرض الإشعارات.");
    return;
  }

  openPage("notifications");
});

// 13. التحقق من الجلسة عند فتح الموقع
async function initializePlatform() {
  try {
    const {
      data: { session },
      error
    } = await db.auth.getSession();

    if (error) throw error;

    if (session?.user) {
      await loadPlatform(session.user);
    }

  } catch (error) {
    console.error("Initialization error:", error);
    showMessage("تعذر الاتصال: " + error.message);
  }
}

// 14. متابعة تغير حالة تسجيل الدخول
db.auth.onAuthStateChange((event, session) => {
  if (event === "SIGNED_OUT") {
    currentUser = null;
    currentProfile = null;

    $("mainSection").classList.add("hidden");
    $("authSection").classList.remove("hidden");
    $("logoutBtn").classList.add("hidden");
  }
});

// 15. تشغيل المنصة
initializePlatform();

console.log("رحلة البكالوريا: تم تحميل التطبيق.");
