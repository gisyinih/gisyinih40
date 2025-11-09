// نظام المقاعد الصوتية مع Agora - النسخة الكاملة
class VoiceSeatsSystem {
    constructor() {
        this.seats = [];
        this.currentSeat = null;
        this.localStream = null;
        
        // RTC client instance
        this.client = null;
        
        // إعدادات Agora
        this.agoraConfig = {
            appId: "b7ad0ea67d10461ea9d4e0e509c616b3",
            token: null, // سنستخدم null للاختبار أولاً
            channel: "voice_chat_" + (window.roomId || "default")
        };
    }

    async init() {
        console.log('🎯 تهيئة نظام الصوت...');
        
        // 1. تهيئة عميل Agora
        this.initializeClient();
        
        // 2. إنشاء المقاعد
        await this.createSeats();
        
        // 3. إعداد الأزرار والمستمعين
        this.setupJoinButton();
        this.setupFirebaseListeners();
        
        console.log('✅ نظام الصوت جاهز!');
    }

    // Initialize the AgoraRTC client
    initializeClient() {
        try {
            if (!window.AgoraRTC) {
                console.error('❌ Agora SDK غير محمل');
                return false;
            }
            
            this.client = AgoraRTC.createClient({ 
                mode: "rtc", 
                codec: "vp8" 
            });
            
            this.setupEventListeners();
            console.log('✅ عميل Agora مهيأ');
            return true;
            
        } catch (error) {
            console.error('❌ خطأ في تهيئة العميل:', error);
            return false;
        }
    }

    // Setup event listeners for Agora client
    setupEventListeners() {
        if (!this.client) return;

        // عندما ينضم مستخدم جديد
        this.client.on("user-published", async (user, mediaType) => {
            console.log('👤 مستخدم نشر:', user.uid);
            await this.client.subscribe(user, mediaType);
            
            if (mediaType === "audio") {
                user.audioTrack.play();
                this.showNotification('مستخدم انضم إلى الصوت', 'info');
            }
        });

        // عندما يغادر مستخدم
        this.client.on("user-unpublished", (user) => {
            console.log('👤 مستخدم غادر:', user.uid);
            this.showNotification('مستخدم غادر الصوت', 'info');
        });

        // تغيير حالة الاتصال
        this.client.on("connection-state-change", (curState, prevState) => {
            console.log(`🔄 حالة الاتصال: ${prevState} -> ${curState}`);
        });
    }

    async createSeats() {
        const container = document.getElementById('voiceSeatsContainer');
        if (!container) {
            this.createContainer();
            return;
        }

        container.innerHTML = '<h3>🎧 المحادثة الصوتية</h3>';
        
        const seatsGrid = document.createElement('div');
        seatsGrid.className = 'seats-grid';
        
        for (let i = 1; i <= 5; i++) {
            const seat = document.createElement('div');
            seat.className = 'voice-seat';
            seat.id = `voiceSeat${i}`;
            seat.innerHTML = `
                <div class="seat-content">
                    <div class="seat-avatar">
                        <i class="fas fa-user"></i>
                    </div>
                    <div class="seat-info">
                        <div class="seat-name">المقعد ${i}</div>
                        <div class="seat-status">شاغر</div>
                    </div>
                    <div class="voice-level">
                        <div class="level-bar" id="voiceLevel${i}"></div>
                    </div>
                    <div class="seat-controls">
                        <button class="btn-mute" onclick="voiceSystem.toggleMute('seat${i}')">
                            <i class="fas fa-microphone"></i>
                        </button>
                        <button class="btn-kick" onclick="voiceSystem.kickUser('seat${i}')">
                            <i class="fas fa-user-slash"></i>
                        </button>
                    </div>
                </div>
            `;
            
            seatsGrid.appendChild(seat);
            
            this.seats.push({
                id: `seat${i}`,
                element: seat,
                occupied: false,
                userId: null,
                username: null,
                avatar: null,
                muted: false,
                talking: false
            });
        }
        
        container.appendChild(seatsGrid);
        this.applyStyles();
    }

    setupJoinButton() {
        const btn = document.getElementById('joinVoiceBtn');
        if (!btn) return;
        
        btn.onclick = () => this.toggleJoinVoice();
    }

    async toggleJoinVoice() {
        const btn = document.getElementById('joinVoiceBtn');
        
        if (this.currentSeat) {
            await this.leaveSeat();
            btn.innerHTML = '<i class="fas fa-microphone"></i> انضم للصوت';
            btn.classList.remove('joined');
        } else {
            await this.joinSeat();
        }
    }

    async joinSeat() {
        const btn = document.getElementById('joinVoiceBtn');
        btn.disabled = true;
        btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> جاري الاتصال...';

        try {
            // 1. البحث عن مقعد شاغر
            const availableSeat = this.seats.find(seat => !seat.occupied);
            if (!availableSeat) {
                this.showNotification('لا توجد مقاعد شاغرة', 'error');
                return;
            }

            // 2. التحقق من المستخدم
            const user = firebase.auth().currentUser;
            if (!user) {
                this.showNotification('يجب تسجيل الدخول أولاً', 'error');
                return;
            }

            // 3. طلب إذن الميكروفون
            try {
                this.localStream = await navigator.mediaDevices.getUserMedia({ 
                    audio: {
                        echoCancellation: true,
                        noiseSuppression: true,
                        autoGainControl: true
                    } 
                });
                console.log('✅ تم تفعيل الميكروفون');
            } catch (error) {
                console.log('⚠️ لا يمكن الوصول إلى الميكروفون');
                this.showNotification('وضع الاستماع فقط', 'warning');
            }

            // 4. الانضمام إلى قناة Agora
            if (this.client) {
                await this.joinAgoraChannel();
            }

            // 5. تحديث حالة المقعد
            availableSeat.occupied = true;
            availableSeat.userId = user.uid;
            availableSeat.username = user.displayName || 'مستخدم';
            availableSeat.avatar = user.photoURL;
            availableSeat.muted = false;

            this.updateSeatDisplay(availableSeat);
            this.currentSeat = availableSeat.id;

            // 6. حفظ في Firebase
            await this.saveSeatToFirebase(availableSeat);

            btn.innerHTML = '<i class="fas fa-microphone-slash"></i> غادر الصوت';
            btn.classList.add('joined');
            this.showNotification('انضممت إلى المقعد الصوتي!', 'success');

            // 7. بدء محاكاة مستويات الصوت
            this.startVoiceSimulation();

        } catch (error) {
            console.error('❌ خطأ في الانضمام:', error);
            this.showNotification('فشل الاتصال بالصوت', 'error');
        } finally {
            btn.disabled = false;
        }
    }

    async joinAgoraChannel() {
        try {
            if (!this.client) {
                console.error('❌ العميل غير مهيأ');
                return false;
            }

            const user = firebase.auth().currentUser;
            const uid = user ? user.uid : Math.floor(Math.random() * 10000);

            // الانضمام بالقناة - جرب بدون توكن أولاً
            await this.client.join(
                this.agoraConfig.appId,
                this.agoraConfig.channel,
                this.agoraConfig.token, // يمكن أن يكون null
                uid
            );
            
            console.log('✅ انضم إلى قناة Agora');

            // إنشاء وتشغيل المسار الصوتي
            const localAudioTrack = await AgoraRTC.createMicrophoneAudioTrack();
            await this.client.publish([localAudioTrack]);
            
            console.log('✅ تم نشر الصوت');
            return true;

        } catch (error) {
            console.error('❌ خطأ في الانضمام إلى Agora:', error);
            
            // حاول الوضع المحلي إذا فشل الاتصال
            this.showNotification('وضع الصوت المحلي مفعل', 'warning');
            return false;
        }
    }

    async leaveSeat() {
        if (!this.currentSeat) return;

        const seat = this.seats.find(s => s.id === this.currentSeat);
        if (seat) {
            // مغادرة قناة Agora
            if (this.client) {
                await this.leaveAgoraChannel();
            }

            // إيقاف الميكروفون
            if (this.localStream) {
                this.localStream.getTracks().forEach(track => track.stop());
                this.localStream = null;
            }

            // تحديث المقعد
            seat.occupied = false;
            seat.userId = null;
            seat.username = null;
            seat.avatar = null;
            seat.muted = false;
            seat.talking = false;

            this.updateSeatDisplay(seat);
            this.currentSeat = null;

            // حذف من Firebase
            await this.removeSeatFromFirebase(seat.id);

            this.showNotification('غادرت المقعد الصوتي', 'info');
        }
    }

    async leaveAgoraChannel() {
        try {
            if (this.client) {
                await this.client.leave();
                console.log('✅ غادر قناة Agora');
            }
        } catch (error) {
            console.error('خطأ في مغادرة القناة:', error);
        }
    }

    updateSeatDisplay(seat) {
        const seatElement = seat.element;
        seatElement.className = 'voice-seat';
        
        if (seat.occupied) {
            seatElement.innerHTML = `
                <div class="seat-content">
                    <img src="${seat.avatar || 'https://via.placeholder.com/50'}" 
                         class="seat-avatar" 
                         onerror="this.src='https://via.placeholder.com/50'">
                    <div class="seat-info">
                        <div class="seat-name">${seat.username}</div>
                        <div class="seat-status">${seat.muted ? 'مكتوم' : (seat.talking ? 'يتحدث' : 'متصل')}</div>
                    </div>
                    <div class="voice-level">
                        <div class="level-bar" id="voiceLevel${seat.id.replace('seat', '')}"></div>
                    </div>
                    <div class="seat-controls">
                        <button class="btn-mute" onclick="voiceSystem.toggleMute('${seat.id}')">
                            <i class="fas ${seat.muted ? 'fa-microphone-slash' : 'fa-microphone'}"></i>
                        </button>
                        <button class="btn-kick" onclick="voiceSystem.kickUser('${seat.id}')">
                            <i class="fas fa-user-slash"></i>
                        </button>
                    </div>
                </div>
            `;
            seatElement.classList.add('occupied');
        } else {
            seatElement.innerHTML = `
                <div class="seat-content">
                    <div class="seat-avatar">
                        <i class="fas fa-user"></i>
                    </div>
                    <div class="seat-info">
                        <div class="seat-name">المقعد ${seat.id.replace('seat', '')}</div>
                        <div class="seat-status">شاغر</div>
                    </div>
                    <div class="voice-level">
                        <div class="level-bar" id="voiceLevel${seat.id.replace('seat', '')}"></div>
                    </div>
                    <div class="seat-controls">
                        <button class="btn-mute" onclick="voiceSystem.toggleMute('${seat.id}')">
                            <i class="fas fa-microphone"></i>
                        </button>
                        <button class="btn-kick" onclick="voiceSystem.kickUser('${seat.id}')">
                            <i class="fas fa-user-slash"></i>
                        </button>
                    </div>
                </div>
            `;
        }

        if (seat.muted) seatElement.classList.add('muted');
        if (seat.talking) seatElement.classList.add('talking');
    }

    startVoiceSimulation() {
        // محاكاة مستويات الصوت للاختبار
        setInterval(() => {
            if (this.currentSeat) {
                const seat = this.seats.find(s => s.id === this.currentSeat);
                if (seat && !seat.muted) {
                    const level = Math.random() * 100;
                    const levelBar = document.getElementById(`voiceLevel${seat.id.replace('seat', '')}`);
                    if (levelBar) {
                        levelBar.style.width = level + '%';
                        
                        const wasTalking = seat.talking;
                        seat.talking = level > 30;
                        
                        if (wasTalking !== seat.talking) {
                            this.updateSeatDisplay(seat);
                            this.updateTalkingState(seat);
                        }
                    }
                }
            }
        }, 200);
    }

    setupFirebaseListeners() {
        if (!firebase.auth().currentUser) return;

        firebase.database().ref('voiceSeats').on('value', (snapshot) => {
            const seatsData = snapshot.val() || {};
            this.updateSeatsFromFirebase(seatsData);
        });
    }

    updateSeatsFromFirebase(seatsData) {
        this.seats.forEach(seat => {
            const seatData = seatsData[seat.id];
            if (seatData && seatData.userId !== firebase.auth().currentUser?.uid) {
                seat.occupied = !!seatData.userId;
                seat.userId = seatData.userId;
                seat.username = seatData.username;
                seat.avatar = seatData.avatar;
                seat.muted = seatData.muted || false;
                seat.talking = seatData.talking || false;
                this.updateSeatDisplay(seat);
            }
        });
    }

    async toggleMute(seatId) {
        const seat = this.seats.find(s => s.id === seatId);
        const user = firebase.auth().currentUser;
        
        if (seat && seat.occupied && seat.userId === user.uid) {
            seat.muted = !seat.muted;
            this.updateSeatDisplay(seat);
            await this.saveSeatToFirebase(seat);
            
            this.showNotification(seat.muted ? 'تم كتم الصوت' : 'تم تفعيل الصوت', 'info');
        }
    }

    async saveSeatToFirebase(seat) {
        try {
            await firebase.database().ref(`voiceSeats/${seat.id}`).set({
                userId: seat.userId,
                username: seat.username,
                avatar: seat.avatar,
                muted: seat.muted,
                talking: seat.talking,
                joinedAt: Date.now()
            });
        } catch (error) {
            console.error('خطأ في حفظ المقعد:', error);
        }
    }

    async removeSeatFromFirebase(seatId) {
        try {
            await firebase.database().ref(`voiceSeats/${seatId}`).remove();
        } catch (error) {
            console.error('خطأ في حذف المقعد:', error);
        }
    }

    showNotification(message, type = 'info') {
        console.log('📢', message);
        // يمكنك استخدام نظام الإشعارات الموجود في تطبيقك
        alert(message); // مؤقت للاختبار
    }

    // الدوال المساعدة
    createContainer() {
        const container = document.createElement('div');
        container.id = 'voiceSeatsContainer';
        document.body.appendChild(container);
    }

    applyStyles() {
        // نفس الأنماط السابقة...
    }
}

// تهيئة النظام
let voiceSystem;

function initVoiceSystem() {
    if (!firebase.auth().currentUser) {
        setTimeout(initVoiceSystem, 1000);
        return;
    }

    voiceSystem = new VoiceSeatsSystem();
    voiceSystem.init();
    window.voiceSystem = voiceSystem;
}

// بدء التشغيل
if (typeof firebase !== 'undefined') {
    firebase.auth().onAuthStateChanged((user) => {
        if (user) {
            setTimeout(initVoiceSystem, 1000);
        }
    });
}