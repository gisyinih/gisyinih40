// العناصر الأساسية في الصفحة
const messagesContainer = document.getElementById('messagesContainer');
const messageInput = document.getElementById('messageInput');
const userList = document.getElementById('userList');
const onlineCount = document.getElementById('onlineCount');
const onlineCountBadge = document.getElementById('onlineCountBadge');
const roomTitle = document.getElementById('roomTitle');
const roomStatus = document.getElementById('roomStatus');
const roomPermissions = document.getElementById('roomPermissions');
const chatPermission = document.getElementById('chatPermission');
const invitePermission = document.getElementById('invitePermission');
const usersSidebar = document.getElementById('usersSidebar');
const toggleUsersBtn = document.getElementById('toggleUsersBtn');
const scrollToBottomBtn = document.getElementById('scrollToBottomBtn');
const adminPanelBtn = document.getElementById('adminPanelBtn');
const adminPanel = document.getElementById('adminPanel');
const transferOwnerBtn = document.getElementById('transferOwnerBtn');
const userOptionsModal = document.getElementById('userOptionsModal');
const selectedUserName = document.getElementById('selectedUserName');
const selectedUserAvatar = document.getElementById('selectedUserAvatar');
const selectedUserRole = document.getElementById('selectedUserRole');
const selectedUserStatus = document.getElementById('selectedUserStatus');
const selectedUserBio = document.getElementById('selectedUserBio');
const selectedUserPoints = document.getElementById('selectedUserPoints');
const kickOption = document.getElementById('kickOption');
const adminOption = document.getElementById('adminOption');
const moderatorOption = document.getElementById('moderatorOption');
const vipOption = document.getElementById('vipOption');
const transferOwnerOption = document.getElementById('transferOwnerOption');
const adminToggleText = document.getElementById('adminToggleText');
const moderatorToggleText = document.getElementById('moderatorToggleText');
const vipToggleText = document.getElementById('vipToggleText');
const controlMessageModal = document.getElementById('controlMessageModal');
const controlMessageText = document.getElementById('controlMessageText');
const controlMessageTarget = document.getElementById('controlMessageTarget');
const controlMessageSpecificUser = document.getElementById('controlMessageSpecificUser');
const permissionDenied = document.getElementById('permissionDenied');
const permissionMessage = document.getElementById('permissionMessage');
const editMessageModal = document.getElementById('editMessageModal');
const editMessageText = document.getElementById('editMessageText');
const typingIndicator = document.getElementById('typingIndicator');
const notification = document.getElementById('notification');
const notificationMessage = document.getElementById('notificationMessage');
const importantMessageBtn = document.getElementById('importantMessageBtn');
const loadingMessages = document.getElementById('loadingMessages');
const userSearchInput = document.getElementById('userSearchInput');
const storeModal = document.getElementById('storeModal');
const storeItems = document.getElementById('storeItems');
const friendsModal = document.getElementById('friendsModal');
const friendsRequestsList = document.getElementById('friendsRequestsList');
const friendRequestsBadge = document.getElementById('friendRequestsBadge');
const messagesModal = document.getElementById('messagesModal');
const privateMessagesList = document.getElementById('privateMessagesList');
const unreadMessagesBadge = document.getElementById('unreadMessagesBadge');
const userPointsBadge = document.getElementById('userPointsBadge');

// الحصول على معرف الغرفة من الرابط
const urlParams = new URLSearchParams(window.location.search);
const roomId = urlParams.get('roomId');

// متغيرات الحالة
let currentUser = null;
let currentUsername = localStorage.getItem('username') || "مستخدم";
let currentUserAvatar = localStorage.getItem('avatar') || "https://via.placeholder.com/50";
let currentUserStatus = localStorage.getItem('status') || "online";
let currentUserPoints = parseInt(localStorage.getItem('points')) || 150;
let selectedUserId = null;
let selectedUserData = null;
let isAdmin = false;
let isModerator = false;
let isVIP = false;
let isRoomOwner = false;
let roomAdmins = {};
let roomModerators = {};
let roomVIPs = {};
let roomData = {};
let bannedUsers = {};
let onlineUsers = {};
let isScrolledUp = false;
let userPermissions = {};
let typingTimeout = null;
let isTyping = false;
let messagesLimit = 50;
let oldestMessageTimestamp = null;
let editingMessageId = null;
let userPresenceRef = null;
let messagesRef = null;
let typingRef = null;
let friendRequestsRef = null;
let privateMessagesRef = null;
let userItemsRef = null;
let unreadMessagesCount = 0;
let friendRequestsCount = 0;

// ===== نظام متكامل لجلب بيانات المستخدم =====

// دالة رئيسية لجلب بيانات المستخدم الحالي
async function loadCurrentUserData() {
    try {
        const user = firebase.auth().currentUser;
        if (!user) {
            console.log('❌ لا يوجد مستخدم مسجل');
            return null;
        }

        console.log('👤 جاري جلب بيانات المستخدم:', user.uid);
        
        const userRef = firebase.database().ref('users/' + user.uid);
        const snapshot = await userRef.once('value');
        
        if (snapshot.exists()) {
            const userData = snapshot.val();
            console.log('✅ تم جلب بيانات المستخدم:', userData);
            
            // تحديث المتغيرات المحلية
            currentUsername = userData.username || user.displayName || "مستخدم";
            currentUserAvatar = userData.avatar || user.photoURL || "https://via.placeholder.com/50";
            currentUserPoints = userData.points || 150;
            currentUserStatus = userData.status || "online";
            
            // حفظ في localStorage
            localStorage.setItem('username', currentUsername);
            localStorage.setItem('avatar', currentUserAvatar);
            localStorage.setItem('points', currentUserPoints);
            localStorage.setItem('status', currentUserStatus);
            
            // تحديث الواجهة
            updateUserUI(userData);
            
            return userData;
        } else {
            console.log('⚠️ المستخدم غير موجود في قاعدة البيانات، جاري إنشاء حساب جديد...');
            return await createNewUser(user);
        }
    } catch (error) {
        console.error('❌ خطأ في جلب بيانات المستخدم:', error);
        return null;
    }
}

// دالة لإنشاء مستخدم جديد
async function createNewUser(user) {
    try {
        const userData = {
            username: user.displayName || user.email?.split('@')[0] || "مستخدم_" + Math.random().toString(36).substr(2, 5),
            email: user.email || "",
            avatar: user.photoURL || "https://via.placeholder.com/120?text=USER",
            joinDate: new Date().toISOString(),
            lastActive: new Date().toISOString(),
            isOnline: true,
            status: "online",
            points: 150,
            level: 1,
            rank: "member",
            bio: "مرحباً! أنا مستخدم جديد 👋",
            stats: {
                totalMessages: 0,
                totalRooms: 0,
                onlineHours: 0,
                achievementCount: 0,
                giftsSent: 0,
                giftsReceived: 0
            },
            achievements: [],
            friends: [],
            blockedUsers: [],
            settings: {
                notifications: true,
                sound: true,
                theme: "light"
            },
            provider: user.providerData && user.providerData[0] ? user.providerData[0].providerId : 'anonymous'
        };

        await firebase.database().ref('users/' + user.uid).set(userData);
        console.log('✅ تم إنشاء مستخدم جديد:', userData);
        
        // تحديث المتغيرات المحلية
        currentUsername = userData.username;
        currentUserAvatar = userData.avatar;
        currentUserPoints = userData.points;
        currentUserStatus = userData.status;
        
        // حفظ في localStorage
        localStorage.setItem('username', currentUsername);
        localStorage.setItem('avatar', currentUserAvatar);
        localStorage.setItem('points', currentUserPoints);
        localStorage.setItem('status', currentUserStatus);
        
        // تحديث الواجهة
        updateUserUI(userData);
        
        return userData;
    } catch (error) {
        console.error('❌ خطأ في إنشاء مستخدم جديد:', error);
        return null;
    }
}

// دالة لتحديث واجهة المستخدم
function updateUserUI(userData) {
    try {
        // تحديث نقاط المستخدم
        if (userPointsBadge) {
            userPointsBadge.textContent = userData.points || 150;
        }
        
        // تحديث معلومات المستخدم في القوائم الجانبية
        updateOnlineUsersList();
        
        console.log('✅ تم تحديث واجهة المستخدم');
    } catch (error) {
        console.error('❌ خطأ في تحديث واجهة المستخدم:', error);
    }
}

// دالة لجلب بيانات مستخدم آخر (للعرض في البروفايل)
async function getUserProfile(userId) {
    try {
        console.log('👤 جاري جلب بروفايل المستخدم:', userId);
        
        const userRef = firebase.database().ref('users/' + userId);
        const snapshot = await userRef.once('value');
        
        if (snapshot.exists()) {
            const userData = snapshot.val();
            console.log('✅ تم جلب بروفايل المستخدم:', userData);
            return userData;
        } else {
            console.log('❌ المستخدم غير موجود:', userId);
            return null;
        }
    } catch (error) {
        console.error('❌ خطأ في جلب بروفايل المستخدم:', error);
        return null;
    }
}

// دالة لتحديث بيانات المستخدم
async function updateUserProfile(updates) {
    try {
        const user = firebase.auth().currentUser;
        if (!user) {
            console.log('❌ لا يوجد مستخدم مسجل');
            return false;
        }

        console.log('🔄 جاري تحديث بيانات المستخدم:', updates);
        
        await firebase.database().ref('users/' + user.uid).update(updates);
        
        // تحديث البيانات المحلية
        if (updates.username) {
            currentUsername = updates.username;
            localStorage.setItem('username', updates.username);
        }
        if (updates.avatar) {
            currentUserAvatar = updates.avatar;
            localStorage.setItem('avatar', updates.avatar);
        }
        if (updates.points) {
            currentUserPoints = updates.points;
            localStorage.setItem('points', updates.points);
        }
        if (updates.status) {
            currentUserStatus = updates.status;
            localStorage.setItem('status', updates.status);
        }
        
        console.log('✅ تم تحديث بيانات المستخدم');
        return true;
    } catch (error) {
        console.error('❌ خطأ في تحديث بيانات المستخدم:', error);
        return false;
    }
}

// دالة لزيادة نقاط المستخدم
async function addUserPoints(pointsToAdd, reason = "") {
    try {
        const user = firebase.auth().currentUser;
        if (!user) return false;

        const userRef = firebase.database().ref('users/' + user.uid);
        const snapshot = await userRef.once('value');
        
        if (snapshot.exists()) {
            const userData = snapshot.val();
            const newPoints = (userData.points || 0) + pointsToAdd;
            
            await userRef.update({
                points: newPoints,
                lastActive: new Date().toISOString()
            });
            
            // تحديث البيانات المحلية
            currentUserPoints = newPoints;
            localStorage.setItem('points', newPoints);
            
            // تحديث الواجهة
            if (userPointsBadge) {
                userPointsBadge.textContent = newPoints;
            }
            
            console.log(`✅ تم إضافة ${pointsToAdd} نقطة للمستخدم. السبب: ${reason}`);
            return true;
        }
        return false;
    } catch (error) {
        console.error('❌ خطأ في إضافة النقاط:', error);
        return false;
    }
}

// دالة لتحديث النشاط الأخير
async function updateLastActivity() {
    try {
        const user = firebase.auth().currentUser;
        if (!user) return;

        await firebase.database().ref('users/' + user.uid).update({
            lastActive: new Date().toISOString(),
            isOnline: true
        });
    } catch (error) {
        console.error('❌ خطأ في تحديث النشاط:', error);
    }
}

// دالة لجلب إحصائيات المستخدم
async function getUserStats(userId) {
    try {
        const userRef = firebase.database().ref('users/' + userId);
        const snapshot = await userRef.once('value');
        
        if (snapshot.exists()) {
            const userData = snapshot.val();
            return userData.stats || {};
        }
        return {};
    } catch (error) {
        console.error('❌ خطأ في جلب إحصائيات المستخدم:', error);
        return {};
    }
}

// دالة لجلب أصدقاء المستخدم
async function getUserFriends(userId) {
    try {
        const userRef = firebase.database().ref('users/' + userId + '/friends');
        const snapshot = await userRef.once('value');
        
        if (snapshot.exists()) {
            return snapshot.val() || [];
        }
        return [];
    } catch (error) {
        console.error('❌ خطأ في جلب أصدقاء المستخدم:', error);
        return [];
    }
}

// دالة للبحث عن المستخدمين
async function searchUsers(query) {
    try {
        const usersRef = firebase.database().ref('users');
        const snapshot = await usersRef.once('value');
        const results = [];
        
        snapshot.forEach(childSnapshot => {
            const user = childSnapshot.val();
            if (user.username && user.username.toLowerCase().includes(query.toLowerCase())) {
                results.push({
                    id: childSnapshot.key,
                    ...user
                });
            }
        });
        
        return results;
    } catch (error) {
        console.error('❌ خطأ في البحث عن المستخدمين:', error);
        return [];
    }
}

// ===== التهيئة الرئيسية للتطبيق =====
function initializeApp() {
    console.log('🚀 Starting application initialization...');
    
    // تعيين roomId عالمي
    window.roomId = roomId;
    
    // تهيئة نظام الهدايا إذا كان موجوداً
    if (typeof giftSystem !== 'undefined') {
        giftSystem.init();
    }
    
    // تهيئة نظام المقاعد الصوتية إذا كان موجوداً
    if (typeof initializeVoiceSeatsManager !== 'undefined') {
        setTimeout(initializeVoiceSeatsManager, 3000);
    }
}

// ===== استجابة لتغير حالة المصادقة =====
firebase.auth().onAuthStateChanged(async user => {
  if (user) {
    currentUser = user;
    window.currentUser = user;
    
    console.log('👤 User authenticated:', user.uid);
    
    // جلب بيانات المستخدم أولاً
    await loadCurrentUserData();
    
    // تحديث نقاط المستخدم في الواجهة
    if (userPointsBadge) {
        userPointsBadge.textContent = currentUserPoints;
    }
    
    // تحميل بيانات الغرفة والتحقق من الصلاحيات
    const roomLoaded = await loadRoomData();
    
    // إذا فشل تحميل الغرفة، توقف هنا
    if (!roomLoaded) {
        return;
    }
    
    // تحميل صلاحيات المستخدم
    const permissionsSnapshot = await firebase.database().ref(`roomPermissions/${roomId}/${user.uid}`).once('value');
    userPermissions = permissionsSnapshot.val() || {
      allowed: true,
      canChat: true,
      canInvite: false,
      canManageMessages: false,
      canManageUsers: false,
      canManageRoom: false
    };
    
    // تحديث عرض الصلاحيات
    updatePermissionsDisplay();
    
    // إذا كان المستخدم غير مصرح له، لا نكمل تحميل الصفحة
    if (!userPermissions.allowed) {
      permissionDenied.style.display = "flex";
      permissionMessage.textContent = userPermissions.message || "ليس لديك الصلاحية للدخول إلى هذه الغرفة";
      return;
    }
    
    // تحديث حالة المستخدم في الغرفة
    updateUserPresence();
    
    // الاستماع لتحديثات المديرين
    firebase.database().ref(`rooms/${roomId}/admins`).on("value", snapshot => {
      roomAdmins = snapshot.val() || {};
      isAdmin = roomAdmins.hasOwnProperty(user.uid);
      isRoomOwner = roomData.owner === user.uid;
      updateUIForAdminStatus();
    });
    
    // الاستماع لتحديثات المساعدين
    firebase.database().ref(`rooms/${roomId}/moderators`).on("value", snapshot => {
      roomModerators = snapshot.val() || {};
      isModerator = roomModerators.hasOwnProperty(user.uid);
      updateUIForAdminStatus();
    });
    
    // الاستماع لتحديثات الأعضاء المميزين
    firebase.database().ref(`rooms/${roomId}/vips`).on("value", snapshot => {
      roomVIPs = snapshot.val() || {};
      isVIP = roomVIPs.hasOwnProperty(user.uid);
      updateUIForAdminStatus();
    });
    
    // الاستماع للأعضاء المتواجدين
    firebase.database().ref(`roomUsers/${roomId}`).on("value", snapshot => {
      onlineUsers = snapshot.val() || {};
      updateOnlineUsersList();
      const onlineCountValue = Object.keys(onlineUsers).length;
      onlineCount.textContent = onlineCountValue;
      onlineCountBadge.textContent = onlineCountValue;
      
      updateControlMessageUsers();
    });
    
    // الاستماع للرسائل
    listenForMessages();
    
    // الاستماع لمؤشرات الكتابة
    listenForTyping();
    
    // الاستماع لطلبات الصداقة
    listenForFriendRequests();
    
    // الاستماع للرسائل الخاصة
    listenForPrivateMessages();
    
    // تحميل العناصر المشتراة من المتجر
    loadUserItems();
    
    // الاستماع لتحديثات نقاط المستخدم
    listenForUserPoints();
    
    // تحديث النشاط كل دقيقة
    setInterval(updateLastActivity, 60000);
    
    // التحقق من التمرير
    if (messagesContainer) {
        messagesContainer.addEventListener('scroll', checkScrollPosition);
        messagesContainer.addEventListener('scroll', loadMoreMessages);
    }
    
    // تهيئة التطبيق
    initializeApp();
    
    console.log('✅ Application loaded successfully');
    
  } else {
    // إذا لم يكن المستخدم مسجلاً دخولاً، تسجيل الدخول تلقائياً كمستخدم مجهول
    console.log('🔐 No user found, signing in anonymously...');
    
    firebase.auth().signInAnonymously()
      .then(() => {
        console.log("✅ تم تسجيل الدخول تلقائياً");
      })
      .catch(error => {
        console.error("❌ خطأ في تسجيل الدخول التلقائي:", error);
        showNotification("حدث خطأ في التسجيل التلقائي", "error");
        
        setTimeout(() => {
          firebase.auth().signInAnonymously();
        }, 3000);
      });
  }
});

// ===== دالة تحميل بيانات الغرفة =====
async function loadRoomData() {
  try {
    console.log('🔄 جاري تحميل بيانات الغرفة:', roomId);
    
    // التحقق من وجود roomId
    if (!roomId) {
      console.error('❌ معرف الغرفة غير محدد');
      showNotification('خطأ في معرف الغرفة', 'error');
      permissionDenied.style.display = "flex";
      permissionMessage.textContent = "معرف الغرفة غير صحيح";
      return false;
    }

    const snapshot = await firebase.database().ref(`rooms/${roomId}`).once('value');
    roomData = snapshot.val();
    
    if (!roomData) {
      console.error('❌ الغرفة غير موجودة:', roomId);
      showNotification('الغرفة غير موجودة', 'error');
      
      permissionDenied.style.display = "flex";
      permissionMessage.textContent = "هذه الغرفة غير موجودة";
      
      return false;
    }
    
    console.log('✅ تم تحميل بيانات الغرفة:', roomData);
    
    // تحديث واجهة المستخدم ببيانات الغرفة
    if (roomTitle) {
      roomTitle.textContent = roomData.name || "غرفة الدردشة";
    }
    
    if (roomStatus) {
      roomStatus.textContent = roomData.isPrivate ? "خاصة" : "عامة";
      roomStatus.style.backgroundColor = roomData.isPrivate ? "var(--owner-color)" : "var(--primary-color)";
    }
    
    // تحديد إذا كان المستخدم هو مالك الغرفة
    isRoomOwner = roomData.owner === currentUser?.uid;
    
    // تحميل أدوار المستخدمين في الغرفة
    await loadUserRoles();
    
    updateUIForAdminStatus();
    
    return true;
    
  } catch (error) {
    console.error("❌ خطأ في تحميل بيانات الغرفة:", error);
    showNotification("خطأ في تحميل بيانات الغرفة", "error");
    
    permissionDenied.style.display = "flex";
    permissionMessage.textContent = "حدث خطأ في تحميل بيانات الغرفة";
    return false;
  }
}

// ===== دالة تحميل أدوار المستخدمين =====
async function loadUserRoles() {
  try {
    // تحميل المديرين
    const adminsSnapshot = await firebase.database().ref(`rooms/${roomId}/admins`).once('value');
    roomAdmins = adminsSnapshot.val() || {};
    isAdmin = roomAdmins.hasOwnProperty(currentUser?.uid);
    
    // تحميل المساعدين
    const moderatorsSnapshot = await firebase.database().ref(`rooms/${roomId}/moderators`).once('value');
    roomModerators = moderatorsSnapshot.val() || {};
    isModerator = roomModerators.hasOwnProperty(currentUser?.uid);
    
    // تحميل الأعضاء المميزين
    const vipsSnapshot = await firebase.database().ref(`rooms/${roomId}/vips`).once('value');
    roomVIPs = vipsSnapshot.val() || {};
    isVIP = roomVIPs.hasOwnProperty(currentUser?.uid);
    
    console.log('🎭 أدوار المستخدم:', {
      isAdmin,
      isModerator,
      isVIP,
      isRoomOwner
    });
    
  } catch (error) {
    console.error("❌ خطأ في تحميل أدوار المستخدمين:", error);
  }
}

// ===== دوال إضافية =====

// الاستماع لتحديثات نقاط المستخدم
function listenForUserPoints() {
  if (!currentUser) return;
  
  firebase.database().ref(`users/${currentUser.uid}/points`).on("value", snapshot => {
    const points = snapshot.val() || 0;
    currentUserPoints = points;
    localStorage.setItem('points', points);
    if (userPointsBadge) {
      userPointsBadge.textContent = points;
    }
  });
}

// ===== دوال مساعدة أساسية =====

function updatePermissionsDisplay() {
  if (chatPermission) {
    chatPermission.style.display = userPermissions.canChat ? 'inline-block' : 'none';
  }
  if (invitePermission) {
    invitePermission.style.display = userPermissions.canInvite ? 'inline-block' : 'none';
  }
}

function updateUserPresence() {
  try {
    if (!currentUser || !roomId) return;
    
    userPresenceRef = firebase.database().ref(`roomUsers/${roomId}/${currentUser.uid}`);
    
    // تحديث حالة المستخدم في الغرفة
    userPresenceRef.set({
      username: currentUsername,
      avatar: currentUserAvatar,
      status: currentUserStatus,
      points: currentUserPoints,
      isAdmin: isAdmin,
      isModerator: isModerator,
      isVIP: isVIP,
      isOwner: isRoomOwner,
      lastActive: firebase.database.ServerValue.TIMESTAMP
    });
    
    // تحديث النشاط عند الخروج
    window.addEventListener('beforeunload', () => {
      if (userPresenceRef) {
        userPresenceRef.remove();
      }
      // تحديث حالة عدم الاتصال
      if (currentUser) {
        firebase.database().ref('users/' + currentUser.uid).update({
          isOnline: false,
          lastActive: new Date().toISOString()
        });
      }
    });
    
    // تحديث حالة الكتابة
    typingRef = firebase.database().ref(`typing/${roomId}/${currentUser.uid}`);
  } catch (error) {
    console.error("❌ خطأ في تحديث حالة المستخدم:", error);
  }
}

function updateUIForAdminStatus() {
  try {
    if (adminPanelBtn) {
      adminPanelBtn.style.display = (isAdmin || isModerator) ? "block" : "none";
    }
    if (transferOwnerBtn) {
      transferOwnerBtn.style.display = isRoomOwner ? "block" : "none";
    }
    if (importantMessageBtn) {
      importantMessageBtn.style.display = (isAdmin || isModerator) ? "block" : "none";
    }
    
    // تحديث خيارات الإدارة في نافذة خيارات المستخدم
    if (kickOption) kickOption.style.display = (isAdmin || isModerator) ? 'flex' : 'none';
    if (adminOption) adminOption.style.display = isRoomOwner ? 'flex' : 'none';
    if (moderatorOption) moderatorOption.style.display = isAdmin ? 'flex' : 'none';
    if (vipOption) vipOption.style.display = isAdmin ? 'flex' : 'none';
    if (transferOwnerOption) transferOwnerOption.style.display = isRoomOwner ? 'flex' : 'none';
    
  } catch (error) {
    console.error("❌ خطأ في تحديث واجهة المدير:", error);
  }
}

function updateOnlineUsersList() {
  if (!userList) return;
  
  userList.innerHTML = '';
  
  Object.entries(onlineUsers).forEach(([userId, userData]) => {
    const userElement = document.createElement('div');
    userElement.className = 'user-item';
    userElement.innerHTML = `
      <img src="${userData.avatar}" class="user-avatar" onerror="this.src='https://via.placeholder.com/40'">
      <div class="user-info">
        <div class="user-name">${userData.username}</div>
        <div class="user-status">${userData.status || 'online'}</div>
      </div>
      <div class="user-role">
        ${userData.isOwner ? '👑' : userData.isAdmin ? '⚡' : userData.isModerator ? '🛡️' : userData.isVIP ? '⭐' : '👤'}
      </div>
    `;
    
    userElement.addEventListener('click', () => {
      showUserOptions(userId, userData.username);
    });
    
    userList.appendChild(userElement);
  });
}

function showNotification(message, type = 'info') {
  if (!notification || !notificationMessage) return;
  
  notificationMessage.textContent = message;
  notification.className = `notification ${type}`;
  notification.style.display = 'block';
  
  setTimeout(() => {
    notification.style.display = 'none';
  }, 3000);
}

// ===== دوال تحتاج للاستكمال (Placeholders) =====

function listenForMessages() {
  console.log('📨 Listening for messages...');
  // سيتم تنفيذها في chat-functions.js
}

function listenForTyping() {
  console.log('⌨️ Listening for typing...');
  // سيتم تنفيذها في chat-functions.js
}

function listenForFriendRequests() {
  console.log('👥 Listening for friend requests...');
  // سيتم تنفيذها في user-management.js
}

function listenForPrivateMessages() {
  console.log('📩 Listening for private messages...');
  // سيتم تنفيذها في user-management.js
}

function loadUserItems() {
  console.log('🛍️ Loading user items...');
  // سيتم تنفيذها في ui-components.js
}

function checkScrollPosition() {
  // سيتم تنفيذها في chat-functions.js
}

function updateControlMessageUsers() {
  if (!controlMessageSpecificUser) return;
  // سيتم تنفيذها في admin-functions.js
}

// ===== تهيئة عند تحميل الصفحة =====
document.addEventListener('DOMContentLoaded', function() {
  console.log('📄 DOM loaded, initializing application...');
  
  // محاولة تسجيل الدخول التلقائي فور تحميل الصفحة
  setTimeout(() => {
    if (!firebase.auth().currentUser) {
      console.log('🔄 Attempting automatic login...');
      firebase.auth().signInAnonymously().catch(error => {
        console.log('⏳ Waiting for auth system...');
      });
    }
  }, 1000);
  
  initializeApp();
});

console.log('🎯 Application core loaded');

// جعل الدوال متاحة عالمياً لاستخدامها في جميع الصفحات
window.loadCurrentUserData = loadCurrentUserData;
window.getUserProfile = getUserProfile;
window.updateUserProfile = updateUserProfile;
window.addUserPoints = addUserPoints;
window.updateLastActivity = updateLastActivity;
window.getUserStats = getUserStats;
window.getUserFriends = getUserFriends;
window.searchUsers = searchUsers;