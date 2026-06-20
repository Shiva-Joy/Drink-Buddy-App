# DrinkBuddy — Complete App Workflow Documentation

> **Stack:** React Native · Expo SDK 53 · Node/Express · MongoDB · Socket.IO · WebRTC  
> **Backend:** `https://drink-buddy-b.onrender.com/api`  
> **Auth:** JWT (access + refresh) stored in AsyncStorage  
> **Navigation:** Pure React state machine — no React Navigation / Expo Router  

---

## Table of Contents

1. [App Architecture Overview](#1-app-architecture-overview)
2. [App Launch & Boot Sequence](#2-app-launch--boot-sequence)
3. [Authentication Workflows](#3-authentication-workflows)
   - 3.1 Registration
   - 3.2 Email Verification
   - 3.3 Login
   - 3.4 Forgot Password / Reset
   - 3.5 Session Refresh & Auto-Logout
4. [Navigation Structure](#4-navigation-structure)
5. [Home Tab Workflows](#5-home-tab-workflows)
6. [Explore Tab Workflows](#6-explore-tab-workflows)
7. [Sessions Tab Workflows](#7-sessions-tab-workflows)
8. [Social Tab Workflows](#8-social-tab-workflows)
   - 8.1 Friends
   - 8.2 Direct Chat (1:1)
   - 8.3 Group Chat
   - 8.4 Voice & Video Calls
   - 8.5 Rooms (Collaborative Sessions)
   - 8.6 Stories
9. [Profile Tab Workflows](#9-profile-tab-workflows)
10. [Notifications Workflow](#10-notifications-workflow)
11. [Bars & Vendors Workflows](#11-bars--vendors-workflows)
12. [Health Report Workflow](#12-health-report-workflow)
13. [Favorites Workflow](#13-favorites-workflow)
14. [Achievements Workflow](#14-achievements-workflow)
15. [DrinkBot (AI) Workflow](#15-drinkbot-ai-workflow)
16. [Real-Time System (Sockets)](#16-real-time-system-sockets)
17. [Push Notifications System](#17-push-notifications-system)
18. [User Role Workflows](#18-user-role-workflows)
    - 18.1 Standard User (Type A)
    - 18.2 Restricted User (A-Back)
    - 18.3 Premium User
    - 18.4 Banned User
    - 18.5 Admin User
19. [Feature Permission System](#19-feature-permission-system)
20. [Account Management Workflows](#20-account-management-workflows)
21. [Media Upload Workflow](#21-media-upload-workflow)
22. [Error Handling & Edge Cases](#22-error-handling--edge-cases)
23. [Complete API Endpoint Reference](#23-complete-api-endpoint-reference)

---

## 1. App Architecture Overview

```
App.js
├── TamaguiProvider          ← UI component theme
├── AuthProvider             ← Global auth state (user, isAuthenticated, loading)
│   └── ToastProvider        ← Global toast notifications
│       └── ErrorBoundary    ← Catches runtime crashes
│           └── AppNavigator ← Pure state-machine router
│               ├── SplashScreen
│               ├── OnboardingScreen (first launch only)
│               ├── LoginScreen
│               ├── RegisterScreen
│               ├── VerifyEmailScreen
│               ├── ForgotPasswordScreen
│               └── HomeTabs  ← Full app shell (authenticated)
│                   ├── Home Tab
│                   ├── Explore Tab
│                   ├── Sessions Tab
│                   ├── Social Tab
│                   └── Profile Tab
```

### Core Services
| Service | Purpose |
|---|---|
| `services/api.js` | All HTTP calls, JWT refresh, retry logic |
| `services/socket.js` | Socket.IO real-time events |
| `services/webrtc.js` | Peer-to-peer audio/video calls |
| `services/notifications.js` | Expo push token registration + config |
| `context/AuthContext.js` | User state, login/logout/register functions |
| `hooks/useFeature.js` | Per-user feature permission checks |
| `hooks/useHomeTabs.js` | Home data loading + socket listeners |

---

## 2. App Launch & Boot Sequence

```
App starts
    │
    ▼
Load Poppins fonts (5s timeout fallback)
    │
    ▼
configureNotifications()
    ├── Set foreground notification handler
    ├── Android: create "messages" channel (HIGH priority)
    └── Android: create "calls" channel (MAX priority, bypassDnd)
    │
    ▼
subscribeToNotifications()
    └── On notification tap → store payload in globalThis.__pendingNotification
    │
    ▼
SplashScreen (logo + spinner)
    │
    ▼
AsyncStorage.getItem('db_onboarding_done')
    ├── null → OnboardingScreen (3 slides) → set key → LoginScreen
    └── 'true' → AppNavigator checks isAuthenticated
                  ├── true  → HomeTabs (skip auth screens)
                  └── false → LoginScreen
```

### Token Check on Launch (AuthContext.checkAuth)
```
getToken() from AsyncStorage
    ├── null → setLoading(false) → show LoginScreen
    └── token found →
            setIsAuthenticated(true)   ← immediate (no flicker)
            setLoading(false)
            background: GET /user/me
                ├── success → setUser(data.user) → registerForPush()
                ├── 401 → clearTokens() → setIsAuthenticated(false)
                └── network error → keep logged in (don't clear on network fail)
```

---

## 3. Authentication Workflows

### 3.1 Registration

```
RegisterScreen
    │
    User fills: Full Name (first + last) · Email · Password · Confirm Password · Date of Birth
    │
    ▼
Client Validation
    ├── Full Name: must have at least 2 words
    ├── Email: valid format check
    ├── Password: min 8 chars + uppercase + number
    │   └── Strength meter: Weak (≤2pts) / Fair (3-4pts) / Strong (5-6pts)
    ├── Confirm Password: must match
    └── Date of Birth: YYYY-MM-DD format · must be 21+ years old
    │
    ▼
POST /auth/register
    { firstName, lastName, email, password, dateOfBirth }
    │
    ├── Success (requiresVerification: true)
    │   ├── Email delivered → "Check email for code" toast → VerifyEmailScreen
    │   └── Email failed (fallbackOtp in response) → show code on-screen → VerifyEmailScreen
    │
    ├── Success (accessToken returned) → auto-login → HomeTabs
    │
    └── Error
        ├── Email already exists → inline field error "Already registered"
        └── Other → toast error message
```

---

### 3.2 Email Verification

```
VerifyEmailScreen
    │
    Props: email, prefilledOtp (optional — shown if email delivery failed)
    │
    ▼
6-digit OTP input (auto-submits when all 6 digits entered)
    │
    ▼
POST /auth/verify-email  { email, otp }
    ├── Success → onVerified() → HomeTabs
    └── Error   → "Invalid or expired code" toast
    │
Resend Code button (with cooldown timer)
    └── POST /auth/resend-verification  { email }
        ├── Success → new OTP sent / new fallbackOtp in response
        └── Error   → toast
```

---

### 3.3 Login

```
LoginScreen
    │
    User fills: Email · Password
    │
    ▼
POST /auth/login  { email, password }
    │
    ├── Success
    │   ├── Store accessToken  → AsyncStorage 'drinkbuddy_token'
    │   ├── Store refreshToken → AsyncStorage 'drinkbuddy_refresh'
    │   ├── setUser(data.user)
    │   ├── setIsAuthenticated(true)
    │   ├── registerForPush() (fire-and-forget)
    │   └── Navigate → HomeTabs
    │
    ├── requiresVerification → VerifyEmailScreen
    │
    └── Error
        ├── Invalid credentials → toast
        ├── Account locked → "Too many attempts, try again later" toast
        └── Account blocked → toast with reason
```

**Account Lock Policy:**
- 5 failed attempts → locked for 2 hours
- Lock auto-clears when `lockUntil` date passes

---

### 3.4 Forgot Password / Reset

```
ForgotPasswordScreen
    │
Step 1: Email input
    └── POST /auth/forgot-password  { email }
        ├── Success → move to Step 2 (OTP + new password)
        └── Error   → "Email not found" toast
    │
Step 2: OTP + New Password + Confirm
    └── POST /auth/reset-password  { email, otp, newPassword }
        ├── Success → onSuccess() → LoginScreen
        └── Error   → "Invalid or expired code" toast
```

---

### 3.5 Session Refresh & Auto-Logout

```
Any authenticated API call returns 401
    │
    ▼
api.request() auto-retry:
    POST /auth/refresh-token  { refreshToken }
    ├── Success → store new accessToken + refreshToken → retry original request
    └── Failure → api.onSessionExpired() fires
                    → setUser(null)
                    → setIsAuthenticated(false)
                    → clearTokens()
                    → navigate to LoginScreen
```

**Retry on cold start (Render free tier):**
- 502 / 503 / 504 → retry up to 3× with exponential backoff (1s → 2s → 4s)

---

## 4. Navigation Structure

DrinkBuddy uses **no navigation library**. All routing is a pure React state machine:

```
AppNavigator state: 'boot' | 'onboarding' | 'login' | 'register' | 'forgot' | 'verify' | 'home'

HomeTabs state per tab — child screens rendered as:
  if (screenOpen) return <ChildScreen onBack={() => setScreenOpen(false)} />

Each HomeTabs child can further push its own sub-screens:
  ProfileScreen → EditProfileScreen → AvatarsScreen
  ProfileScreen → PrivacySecurityScreen
  FriendsScreen → ChatScreen → MessageInfoScreen
  FriendsScreen → GroupChatScreen → GroupInfoScreen
  etc.
```

**No back stack** — screens are replaced by parent's `onBack` callback. Deep nesting handled by composing overlays.

---

## 5. Home Tab Workflows

### Data Loading on Mount (useHomeTabs hook)

```
Mount
  │
  ├── GET /sessions?page=1&limit=5          → recent sessions (for stats display)
  ├── GET /sessions?page=1&limit=200        → all sessions (for weekly analytics)
  ├── GET /notifications/unread-count       → badge count
  ├── GET /chat/unread-count (all convos)   → message badge count
  ├── GET /favorites                        → favorites count
  ├── GET /rooms                            → room count
  └── user.friends.filter(accepted).length  → friend count
```

### Computed Stats (shown on Home tab)
| Stat | Source |
|---|---|
| Total Sessions | `user.drinkingStats.totalSessions` or `allSessions.length` |
| Total Drinks | `user.drinkingStats.totalDrinks` or sum of session drink counts |
| Week Sessions | `allSessions` filtered to last 7 days |
| Friend Count | `user.friends` filtered to `status = 'accepted'` |

### Home Tab UI Components
- **Welcome banner** — user's first name, current level, XP bar
- **Quick stats row** — sessions, drinks, week sessions, friends
- **Stories bar** — friend stories (horizontal scroll); own story circle
- **Recent sessions list** — last 5 sessions
- **DrinkBot FAB** — floating orange button → opens ChatBotScreen overlay
- **Incoming call overlay** — appears when socket fires `callIncoming`

### Incoming Call Flow (from Home)
```
Socket: callIncoming { callId, type, caller }
    │
    ▼
Full-screen incoming call modal
    ├── Accept → navigate to CallScreen (with call already ringing)
    └── Decline → socket: callEnd → dismiss modal
```

---

## 6. Explore Tab Workflows

### Data Sources
- **CocktailDB** (external): `https://www.thecocktaildb.com/api/json/v1/1`
- **SampleAPIs** (external): wines, beers, whiskeys static JSON
- **Backend**: `GET /bars`, `GET /vendors`

```
ExploreScreen loads
    │
    ├── CocktailDB: GET /categories/list.php → drink categories
    │   └── Per category: GET /filter.php?c={category} → drinks list
    │
    ├── SampleAPIs: wines.json + beers.json + whiskeys.json
    │
    ├── GET /bars   → bar listings
    └── GET /vendors → vendor listings
```

### Explore Filters
- **Category pills**: Cocktails / Wines / Beers / Whiskeys
- **Spirit sub-filters**: per drink category

### Drink Detail Workflow
```
Tap drink card → DrinkDetailScreen
    │
    ├── CocktailDB drink (numeric id)
    │   └── GET thecocktaildb.com/lookup.php?i={drinkId}
    │       → parses strIngredient1–15, strMeasure1–15
    │
    ├── SampleAPIs drink (non-numeric id, uses props)
    │   └── Generates: tasting notes, serving instructions, productInfo
    │       by category (Red Wine / Stout / Whiskey / etc.)
    │
    ├── GET /drinks/comments/{drinkId}   → reviews list
    │
    └── User actions:
        ├── Write review: rating (1-5 stars) + text → POST /drinks/comments/{drinkId}
        │   → optimistic append (rolls back on error)
        └── Like comment → PUT /drinks/comments/{drinkId}/{commentId}/like
            → optimistic update (rolls back on error)
```

### Vendor Detail Workflow
```
Tap vendor card → VendorDetailScreen
    │
    No API call — all mock data generated from vendor.category
    │
    3 tabs:
    ├── Products  → 4 mock items per vendor type (Unsplash images)
    ├── Combos    → 3 bundle deals with savings badges
    └── Offers    → promo codes: HAPPY30, WEEKEND15, FIRST200, BIRTHDAY
    │
    Quick action buttons (stubs):
    ├── Order Online → not implemented
    ├── Reserve      → not implemented
    └── Call         → not implemented
```

---

## 7. Sessions Tab Workflows

### Feature Gate
```
useFeature('sessions')
    ├── true  → SessionScreen
    └── false → FeatureDisabled screen
```

### Drinking Session — Full Lifecycle

```
PHASE 1: SETUP
    │
    User enters: session name, drink goal (slider 0–20)
    └── Tap "Start Session" → POST /sessions → session created in DB
    │
PHASE 2: ACTIVE SESSION
    │
    Animated orb displayed (drag gestures to log drinks)
    │
    ├── Add Drink:
    │   ├── 2-minute cooldown enforced between drinks
    │   ├── POST /sessions/{id}/drink
    │   ├── Increment local drink counter
    │   ├── Update BAC estimate: (count × 0.02) − (elapsedHours × 0.015)
    │   └── Check achievement milestones
    │
    ├── Timer: counts elapsed time since session start
    │
    └── Tap "End Session" → PUT /sessions/{id}/end
    │
PHASE 3: REVIEW
    │
    ├── Session summary (duration, drink count, BAC peak estimate)
    ├── Rating: 1–5 stars
    └── Notes: free text
    │
PHASE 4: DONE
    │
    ├── Final stats displayed
    ├── Achievement unlock checks:
    │   ├── First Session (totalSessions = 1)
    │   ├── 5 Sessions milestone
    │   ├── 10 Sessions milestone
    │   └── Drink count milestones
    └── Options: Share · Save · Back to Home
```

### Session History Workflow
```
SessionHistoryScreen
    │
    GET /sessions?page=1&limit=20
    │
    ├── Analytics:
    │   ├── SVG bar chart — drinks per day/week
    │   ├── SVG line chart — sessions over time
    │   └── Stats cards: total sessions, total drinks, avg rating, avg duration
    │
    ├── Paginated list (load more on scroll)
    │
    └── Tap session → SessionDetailsScreen
            ├── View: date/time, duration, drink count, BAC estimate, mood
            ├── Edit: name, notes, rating
            │   └── PUT /sessions/{id}/edit  { name, notes, rating }
            └── Delete → DELETE /sessions/{id}
```

---

## 8. Social Tab Workflows

### 8.1 Friends

```
FriendsScreen — 6 tabs
    │
    ├── ALL:      GET /friends?status=accepted  → list with online dots (live via socket)
    ├── ONLINE:   same list filtered isOnline=true (updated by socket 'presence' events)
    ├── FAVORITES: local AsyncStorage-backed list of favorited friends
    ├── GROUPS:   GET /groups → list → tap → GroupChatScreen
    │             Create Group button → GroupCreateScreen
    ├── REQUESTS: GET /friends?status=pending
    │             ├── Accept  → PUT /friends/respond/{userId}  { status: 'accept' }
    │             └── Decline → PUT /friends/respond/{userId}  { status: 'decline' }
    └── FIND:     text input → GET /friends/search?q={query}
                  └── Tap result → POST /friends/request/{userId}
                      ├── "Request sent" toast
                      └── Error: "Already sent / already friends"
```

### Friend Actions (long press / FriendInfoScreen)
```
FriendInfoScreen
    │
    GET /user/{friendId}  → full profile
    GET /chat/messages/{friendId} → filter type=image/video → shared media grid
    │
    ├── Message → ChatScreen
    ├── Call (voice) → CallScreen (type='audio')
    ├── Call (video) → CallScreen (type='video')
    ├── Block → POST /user/block/{userId}
    │   → removes from friends list, blocks messages/calls
    ├── Remove Friend → DELETE /friends/{userId}
    └── Clear Chat → DELETE /chat/messages/{friendId}/clear
```

---

### 8.2 Direct Chat (1:1)

```
ChatScreen (friendId mode)
    │
LOAD:
    GET /chat/messages/{friendId}  → message history (paginated, load more on scroll-up)
    │
SEND TEXT:
    POST /chat/send/{friendId}  { content: text, type: 'text' }
    → optimistic append → socket 'chatReceive' on recipient side
    │
SEND IMAGE:
    ImagePicker → POST /chat/upload/image (multipart)
    → returns imageUrl → POST /chat/send/{friendId} { type: 'image', imageUri }
    │
SEND VIDEO:
    ImagePicker → POST /chat/upload/video (multipart)
    → returns videoUrl → POST /chat/send/{friendId} { type: 'video', videoUri }
    │
TAKE PHOTO:
    Camera → POST /chat/upload/image (multipart) → send as image
    │
SEND VOICE NOTE:
    Hold record button → Audio.Recording starts (HIGH_QUALITY)
    → Release → if duration < 1s: discard
    → POST /chat/upload/voice (multipart, includes duration)
    → returns voiceUrl → POST /chat/send/{friendId} { type: 'voice', voiceUri, voiceDuration }
    │
MESSAGE INTERACTIONS (long press):
    ├── Reply     → swipe-to-reply or long press → sets replyContext → send with replyText
    ├── React     → emoji picker → PUT /chat/messages/{friendId}/{msgId}/react { emoji }
    ├── Pin       → PUT /chat/messages/{friendId}/{msgId}/pin
    ├── Edit      → (text only) → PUT /chat/messages/{friendId}/{msgId}/edit { content }
    ├── Delete    → DELETE /chat/messages/{friendId}/{msgId}
    ├── Forward   → friend picker → POST /chat/messages/{friendId}/{msgId}/forward { targetUserId }
    └── Info      → MessageInfoScreen (delivery timeline, stats)
    │
READ RECEIPTS:
    ✓  (single dark)  = sent
    ✓✓ (dark)         = delivered / friend is online
    ✓✓ (blue)         = read (friend opened chat)
    └── PUT /chat/messages/{friendId}/{msgId}/read  on open
    │
TYPING INDICATOR:
    Focus input → socket emit 'typing' { to: friendId }
    Stop typing (1s debounce) → socket emit 'stopTyping'
    Receive 'typing' → show animated "..." bubble
    │
MEDIA PLAYBACK:
    ├── Image:  tap → ImageViewerModal (full screen); auto-downloads on receive
    ├── Video:  tap when downloaded → inline video player
    └── Voice:  waveform display, play/pause button, duration counter
```

---

### 8.3 Group Chat

```
GroupCreateScreen
    │
    GET /friends?status=accepted → searchable friend list
    ├── Select members (at least 1 required)
    ├── Group name (required)
    ├── Group description (optional)
    └── Group photo: ImagePicker → POST /chat/upload/image → imageUrl
    │
    POST /groups  { name, description, memberIds, image }
    → onCreated(group) → GroupChatScreen
    │
GroupChatScreen
    │
    GET /groups/{id}/messages  → history
    │
    SEND: POST /groups/{id}/messages  { content, type: 'text' }
    → optimistic append (deduplicated by _id)
    │
    Socket: 'group:message' → append incoming messages
    │
    Header tap → GroupInfoScreen
    │
GroupInfoScreen
    │
    GET /groups/{id}  → full group with members
    │
    Members sorted: Creator → Admins → Members
    Member badges: CREATOR (gold) · ADMIN (blue) · MEMBER (grey) · ONLINE (green dot)
    │
    ├── Admin: rename group → PUT /groups/{id} { name }
    ├── Admin: change photo → upload → PUT /groups/{id} { image: url }
    ├── Member: Leave group → PUT /groups/{id} { removeMembers: [myId] }
    └── Creator: Delete group → DELETE /groups/{id}
```

---

### 8.4 Voice & Video Calls

#### Feature Gate
```
useFeature('chat') → false → cannot initiate or receive calls
```

#### Outgoing Call Flow
```
Tap call button (voice or video)
    │
    ▼
WebRTCService.setupMedia(type)  ← pre-warms camera/mic
    │
    ▼
CallScreen renders (state: 'outgoing')
    │
    ├── webrtcService.startCall(callId, targetUserId, type)
    │   ├── Acquire media stream (camera+mic or mic only)
    │   ├── Create RTCPeerConnection (STUN + TURN servers)
    │   ├── Create SDP offer
    │   └── socket emit 'callOffer' { to: targetUserId, offer, callId, type }
    │
    ├── Show callee avatar + ringing animation
    ├── 45-second timeout → auto-end if no answer
    │
    └── On socket 'callAnswer' received:
        ├── webrtcService.handleAnswer(answer)
        ├── State → 'connecting'
        └── ICE gathering → state → 'connected'
```

#### Incoming Call Flow
```
Socket: 'callIncoming' { callId, type, caller }
    │
    ▼
Incoming call overlay (from HomeTabs or CallScreen)
    │
    ├── Decline →
    │   socket emit 'callEnd' { to: caller.id, callId }
    │   dismiss overlay
    │
    └── Accept →
        CallScreen (state: 'incoming')
        │
        webrtcService.acceptCall(callId, callerId, type, offer)
        ├── Acquire media stream
        ├── Create RTCPeerConnection
        ├── setRemoteDescription(offer)
        ├── Flush queued ICE candidates
        ├── Create SDP answer
        └── socket emit 'callAnswer' { to: callerId, answer, callId }
        │
        ICE exchange → state 'connecting' → state 'connected'
```

#### During Call Controls
| Button | Action |
|---|---|
| Mute | `webrtcService.toggleMute()` → socket 'toggleMedia' (audio) |
| Camera off | `webrtcService.toggleCamera()` → socket 'toggleMedia' (video) |
| Speaker | `webrtcService.toggleSpeaker(enabled)` |
| Flip camera | `webrtcService.switchCamera()` (3-step fallback) |
| End call | `webrtcService.endCall()` → socket 'callEnd' |

#### ICE Reconnection
```
ICE state: 'disconnected'
    └── 6-second grace period
        ├── webrtcService.restartIce()
        │   ├── Reconnected → back to 'connected'
        │   └── Still failing → onCallEnded('disconnected')
ICE state: 'failed' / 'closed' → immediate onCallEnded('disconnected')
```

#### WebRTC Infrastructure
- **STUN**: 5× Google (`stun:stun[1-5].l.google.com:19302`) + 1× Cloudflare
- **TURN**: 4× OpenRelay (`openrelay.metered.ca`) with username/credential
- **Audio routing**: `InCallManager.setForceSpeakerphoneOn(true)` when connected

---

### 8.5 Rooms (Collaborative Drinking Sessions)

#### Feature Gate
```
useFeature('rooms') → false → FeatureDisabled screen
```

```
RoomCreateScreen — 3 tabs:
    │
    ├── BROWSE:  GET /rooms → filterable public room list
    │            Tap room → RoomDetailsScreen
    │            Join room → POST /rooms/{id}/join → RoomScreen
    │
    ├── HISTORY: GET /rooms/history → rooms previously joined
    │
    └── NEW ROOM: form
        ├── Name, description, max members
        ├── Private toggle + optional password
        └── POST /rooms { name, description, maxMembers, isPrivate, password }
            → RoomScreen
    │
    Join by code: POST /rooms/join-by-code { code } → RoomScreen
```

```
RoomScreen — 4 tabs:
    │
    ├── LOBBY:
    │   ├── Members list with ready states
    │   ├── Host sees join requests → approve/deny (socket 'room:request')
    │   └── Host: "Start Session" button
    │
    ├── SESSION:
    │   ├── Shared drink counter (all members see same count live)
    │   ├── My drink button → POST /sessions/{id}/drink → socket 'roomDrink'
    │   ├── BAC estimate per member
    │   └── Reaction strip (emoji burst via socket 'roomReaction')
    │
    ├── CHAT:
    │   └── Text messages (room-scoped)
    │
    └── REQUESTS (host only):
        └── Pending join requests with Accept/Deny

Socket events (bidirectional):
    Emit:  roomJoin, roomLeave, roomDrink, roomReaction
    Listen: room:update, room:session:started, room:session:drink,
            room:session:ended, room:request
```

---

### 8.6 Stories

```
AllStoriesScreen
    │
    GET /stories/friends → all friends' story groups
    │
    ├── Own story circle:
    │   ├── Empty (+) → ImagePicker (images + videos, max 15s)
    │   │   └── POST /stories (multipart: media file + type + caption)
    │   │       → reload stories after 500ms
    │   └── Has stories → StoryViewerScreen (own stories)
    │
    └── Friend story circles:
        ├── Unseen ring: orange gradient
        ├── Seen ring: grey
        └── Tap → StoryViewerScreen
    │
StoryViewerScreen
    │
    Progress bar: 5s/image · 15s/video
    │
    Navigation:
        ├── Tap LEFT 30%  → previous story
        ├── Tap RIGHT 70% → next story (or close when last)
        ├── Long press    → pause timer
        └── Release       → resume timer
    │
    On advance to each story:
        └── POST /stories/{ownerId}/{storyId}/view  (friend stories only)
    │
    Video stories:
        └── expo-av AVVideo → auto-advance on playback complete
    │
    Own story footer:
        ├── Viewer count pill (viewers array length)
        └── Delete button → DELETE /stories/{storyId} → close
    │
    Bottom bar:
        ├── Text reply input (pauses timer on focus)
        ├── Heart button (local animation)
        └── Camera/Send (stub — not implemented)
```

---

## 9. Profile Tab Workflows

### Profile Screen

```
ProfileScreen mounts
    │
    refreshUser() → GET /user/me → update AuthContext
    │
    ├── HERO SECTION
    │   ├── Profile photo (URL) or emoji avatar or initials fallback
    │   ├── Avatar color → hero gradient accent
    │   ├── Name, title (avatarName or preferences.socialLevel)
    │   ├── Star rating badge (drinkingStats.averageRating)
    │   └── Level progress bar:
    │       Level = min(10, floor(totalSessions / 5) + 1)
    │       XP%   = (totalSessions % 5) × 20
    │
    ├── STATS ROW
    │   Sessions · Drinks · Level
    │
    ├── ABOUT ME CARD
    │   Bio · Location chip · Joined date · Interest tag pills (up to 8)
    │
    └── MENU ITEMS
        ├── Edit Profile      → EditProfileScreen
        ├── Achievements      → AchievementsScreen (toast stub: "Coming soon!")
        ├── Drinking Stats    → toast "Coming soon!"
        ├── Friends           → toast "Coming soon!"
        └── Settings          → PrivacySecurityScreen
```

### Edit Profile Workflow
```
EditProfileScreen
    │
    Fields (pre-filled from AuthContext user):
    ├── First name (required)
    ├── Last name
    ├── Bio (max 200 chars, live counter)
    ├── Location
    └── Interest tags: toggle up to 8 from 18 presets
        Presets: Wine, Beer, Cocktails, Whiskey, Craft Beer, Vodka, Gin,
                 Rum, Tequila, Music, Party, Live Shows, Pubs, Clubs,
                 Chill, Social, Foodie, Travel
    │
    AVATAR SECTION:
    ├── Featured avatars grid (2 per row)
    ├── "View All" → AvatarsScreen overlay
    │   └── Search by name/tagline (client-side)
    │       Select → confirm with "Use This" → return selectedAvatar
    └── Current photo preview + Remove option
    │
    PHOTO SECTION:
    └── ImagePicker (1:1 crop, quality 0.8)
        Note: selecting a photo clears avatar selection
    │
    Save button (visible only when hasChanges detected):
    │
    ├── PATH A: Emoji avatar selected
    │   ├── DELETE /user/profile-image  (if existing photo)
    │   └── PUT /user/profile  {
    │           firstName, lastName, bio, location, interestTags,
    │           avatarId, avatarEmoji, avatarColor, avatarName,
    │           profileImage: null
    │       }
    │
    └── PATH B: Custom photo
        ├── DELETE /user/profile-image  (if removeImage flag set)
        ├── POST /user/upload-profile-image (multipart)  (if new photo chosen)
        └── PUT /user/profile  {
                firstName, lastName, bio, location, interestTags,
                avatarId: null, avatarEmoji: null, avatarColor: null
            }
    │
    After save: refreshUser() → onBack()
```

---

### Privacy & Security Workflow
```
PrivacySecurityScreen
    │
    GET /user/privacy-settings → { readReceipts, locationSharing }
    AsyncStorage 'drinkbot_enabled' → drinkbot toggle state
    │
    PRIVACY TOGGLES (optimistic — rollback on error):
    ├── Read Receipts   → PUT /user/privacy-settings { readReceipts: bool }
    ├── Location Sharing → PUT /user/privacy-settings { locationSharing: bool }
    └── DrinkBot        → AsyncStorage.setItem('drinkbot_enabled', value)
    │
    CHANGE PASSWORD modal:
    ├── Current password + new password + confirm
    └── PUT /user/change-password { currentPassword, newPassword }
    │
    ACTIVE SESSIONS modal:
    ├── GET /user/active-sessions  → list of devices/tokens
    └── DELETE /user/sessions/{id}  → revoke session
    │
    BLOCKED USERS modal:
    ├── GET /user/blocked  → list of blocked users
    └── DELETE /user/block/{userId}  → unblock
    │
    EXPORT DATA:
    └── GET /user/export  → user data download
    │
    DELETE ACCOUNT modal:
    ├── Password confirmation required
    └── DELETE /user/account { password }
        → 1s delay → logout() → LoginScreen
```

---

### Visibility Screen
```
VisibilityScreen
    │
    8 controls, each cycles: Everyone → Friends Only → Nobody
    │
    Sections:
    ├── Profile: Photo · Bio · Online Status · Last Seen
    └── Activity: Stories · Drink History · Favorites · Location
    │
    ⚠️  LOCAL STATE ONLY — not persisted to backend
```

---

## 10. Notifications Workflow

```
NotificationScreen
    │
    GET /notifications?page=1&limit=50
    │
    FILTER TABS:
    ├── All
    ├── Unread
    ├── Social   (friend_request, friend_accepted, message, like, story)
    └── Activity (session_reminder, session_complete, achievement, bar_trending,
                  welcome, system)
    │
    TIME GROUPS: NEW · TODAY · YESTERDAY · EARLIER
    │
    TAP NOTIFICATION:
    ├── PUT /notifications/{id}/read
    └── Open NotificationDetailsScreen
        ├── friend_request → "View Profile" + "Accept" buttons (stubs)
        └── session_reminder → "View Session" button (stub)
    │
    INLINE FRIEND REQUEST ACTIONS (in notification row):
    ├── Accept  → PUT /friends/respond/{senderId} { status: 'accept' }
    └── Decline → PUT /friends/respond/{senderId} { status: 'decline' }
    │
    BATCH ACTIONS:
    ├── Mark All Read → PUT /notifications/read-all
    ├── Delete single → DELETE /notifications/{id}
    └── Clear All (confirm modal) → DELETE /notifications
    │
    REAL-TIME:
    └── Socket 'notification' event → prepend new notification to list
```

### Notification Types (11 types)
| Type | Icon | Color |
|---|---|---|
| `friend_request` | UserPlus | Blue |
| `friend_accepted` | Users | Green |
| `message` | MessageCircle | Orange |
| `like` | Heart | Red |
| `story` | Camera | Purple |
| `session_reminder` | Clock | Amber |
| `session_complete` | CheckCircle | Green |
| `achievement` | Award | Gold |
| `bar_trending` | TrendingUp | Blue |
| `welcome` | Sparkles | Orange |
| `system` | Bell | Grey |

---

## 11. Bars & Vendors Workflows

### Feature Gate
```
useFeature('bars') → false → FeatureDisabled screen
```

```
BarsScreen
    │
    GET /bars + GET /vendors  (parallel)
    │
    FILTER PILLS: All · Bar · Pub · Club · Lounge · Restaurant
    │
    SECTIONS: Featured · Recently Added
    │
    ├── Tap bar    → BarsDetailsScreen
    └── Tap vendor → VendorDetailScreen
    │
BarsDetailsScreen
    │
    Displays: hero image, hours, amenities, gallery, rating
    │
    ├── Favorite toggle:
    │   ├── Add    → POST /favorites { type: 'bar', barId, name, ... }
    │   └── Remove → DELETE /favorites/{favoriteId}
    ├── Directions → Linking.openURL('maps://...')
    ├── Call       → Linking.openURL('tel://...')
    └── Share      → Share.share({ message, url })
    │
VendorDetailScreen
    │
    ALL MOCK DATA (no backend calls)
    │
    3 tabs: Products · Combos · Offers
    └── Quick actions: Order / Reserve / Call (all stubs)
```

---

## 12. Health Report Workflow

### Feature Gate
```
useFeature('healthReport') → false → FeatureDisabled screen
```

```
HealthReportScreen
    │
    GET /health/report
    │
    DISPLAYS:
    ├── Health Score (0–100)
    │   ├── ≥75: green "Good"
    │   ├── ≥50: yellow "Moderate"
    │   ├── ≥30: orange "Concerning"
    │   └── <30: red "High Risk"
    │
    ├── Quick stats: This Week drinks, Sessions (30d), Total Hours, Rest Days
    │
    ├── Weekly Usage Gauge:
    │   └── Progress bar vs WHO recommended weekly limit
    │
    ├── 7-Day Trend bar chart:
    │   ├── 0 drinks → grey
    │   ├── 1 drink  → green
    │   ├── 2-3 drinks → yellow
    │   └── >3 drinks  → red
    │
    ├── BAC Estimates:
    │   Current BAC + 7-day Peak (Widmark formula, 70kg body weight)
    │   Formula: (drinks × 0.02) − (elapsedHours × 0.015)
    │
    ├── Key Insights: riskAssessment.warnings array
    │
    └── Tips (3 tabs):
        ├── Health    → data.healthTips
        ├── Workout   → data.workoutTips
        └── Improve   → data.improvementTips
    │
    Pull-to-refresh supported
    Disclaimer: "Not for legal/medical use"
```

---

## 13. Favorites Workflow

```
FavoritesScreen
    │
    GET /favorites?type=bar   ─┐
    GET /favorites?type=drink  ├─ parallel
    │
    TABS: Bars · Drinks
    │
    ├── BARS tab:
    │   ├── Name, type, distance, rating
    │   └── Heart → DELETE /favorites/{id}  (optimistic)
    │
    └── DRINKS tab:
        ├── Name, type, brand, 5-star display, notes
        └── Heart → DELETE /favorites/{id}  (optimistic)
    │
    Add favorites:
    ├── From BarsDetailsScreen → POST /favorites { type:'bar', ... }
    └── From DrinkDetailScreen → POST /favorites { type:'drink', ... }
```

---

## 14. Achievements Workflow

### Feature Gate
```
useFeature('achievements') → false → FeatureDisabled screen
```

```
AchievementsScreen
    │
    No API call — 12 static achievements defined locally
    │
    Progress computed from user.drinkingStats:
    ├── totalSessions  → session-based achievements
    ├── totalDrinks    → drink-based achievements
    └── friends count  → social achievements
    │
    Each achievement:
    ├── Locked:   grey card, progress bar, percentage
    └── Unlocked: colored card, checkmark, unlock date
    │
    12 Achievement definitions:
    ├── First Sip        (1 session)
    ├── Regular          (5 sessions)
    ├── Social Butterfly (10 sessions)
    ├── Party Animal     (25 sessions)
    ├── Century Club     (100 sessions)
    ├── First Drink      (1 drink)
    ├── Ten Drinks       (10 drinks)
    ├── Fifty Drinks     (50 drinks)
    ├── Centurion        (100 drinks)
    ├── Making Friends   (1 friend)
    ├── Social Circle    (5 friends)
    └── Popular          (10 friends)
```

---

## 15. DrinkBot (AI) Workflow

### Feature Gate
```
useFeature('chatbot') → false → FeatureDisabled screen
AsyncStorage 'drinkbot_enabled' = 'false' → also disabled
```

```
ChatBotScreen
    │
    User types message
    │
    STEP 1: Local Knowledge Base search
    └── searchKnowledge(text) — pattern matches against drink knowledge DB
        ├── Match found → reply after 500ms delay (source: 'knowledge_base' 📚)
        └── No match → STEP 2
    │
    STEP 2: Backend AI
    └── POST /chatbot  { message: text, history: conversationHistory }
        ├── Good answer → reply (source: 'ai' 🧠)
        └── Empty/bad  → STEP 3
    │
    STEP 3: Local Fallback
    └── localFallback(text) — regex patterns:
        ├── greetings / thanks / bye
        ├── confirmations
        ├── name / relationship questions
        ├── weather / food / music (off-topic)
        ├── drunk safety advice
        ├── help / app features
        ├── cocktail recipes
        └── health & hydration tips
        → reply (source: 'fallback' 💡 amber)
    │
    Conversation history passed to AI for context (multi-turn)
    Quick question chips shown when no messages
    Clear chat button → resets history
```

---

## 16. Real-Time System (Sockets)

### Connection Lifecycle
```
User logs in → socketService.connect()
    └── io(BASE_URL, { auth: { token } })
    │
    Connected → join user's personal room
    │
    User logs out → socketService.disconnect()
    Socket emits to server: offline status
```

### Complete Socket Event Map

#### Outbound (Client → Server)
| Event | Payload | When |
|---|---|---|
| `sendMessage` | `{ to, content, type, replyText }` | Send DM |
| `sendGroupMessage` | `{ groupId, content, type }` | Send group msg |
| `typing` | `{ to }` | Typing in chat |
| `stopTyping` | `{ to }` | Stop typing |
| `markRead` | `{ messageId, from }` | Open conversation |
| `callOffer` | `{ to, offer, callId, type }` | Start call |
| `callAnswer` | `{ to, answer, callId }` | Accept call |
| `callIceCandidate` | `{ to, candidate, callId }` | ICE exchange |
| `callEnd` | `{ to, callId }` | End/decline call |
| `toggleMedia` | `{ to, callId, kind, enabled }` | Mute/unmute |
| `roomJoin` | `{ roomId }` | Join room |
| `roomLeave` | `{ roomId }` | Leave room |
| `roomDrink` | `{ roomId }` | Log drink in room |
| `roomReaction` | `{ roomId, emoji }` | React in room |
| `storyView` | `{ ownerId, storyId }` | View story |

#### Inbound (Server → Client)
| Event | Payload | Handler |
|---|---|---|
| `chatReceive` | message object | Append to ChatScreen |
| `chatRead` | `{ messageId }` | Update read status |
| `group:message` | message object | Append to GroupChatScreen |
| `typing` | `{ from }` | Show typing bubble |
| `stopTyping` | `{ from }` | Hide typing bubble |
| `callIncoming` | `{ callId, type, caller }` | Show call overlay |
| `callOffer` | `{ offer, callId, caller }` | WebRTC: set remote offer |
| `callAnswer` | `{ answer, callId }` | WebRTC: set remote answer |
| `callIceCandidate` | `{ candidate }` | WebRTC: add ICE candidate |
| `callEnded` | `{ callId, reason }` | End call UI |
| `toggleMedia` | `{ kind, enabled }` | Update remote mute state |
| `notification` | notification object | Prepend to NotificationScreen |
| `presence` | `{ userId, isOnline }` | Update online dots |
| `room:update` | room object | Refresh RoomScreen |
| `room:session:started` | `{ roomId }` | Switch to Session tab in Room |
| `room:session:drink` | `{ userId, count }` | Update shared drink counter |
| `room:session:ended` | `{ roomId }` | Show session summary |
| `room:request` | `{ userId, user }` | Show join request (host) |
| `friend_request` | notification | Refresh Requests tab |

---

## 17. Push Notifications System

```
App boot → configureNotifications()
    ├── Foreground: show banner + sound + badge
    └── Android channels: 'messages' (HIGH) + 'calls' (MAX, bypassDnd)
    │
User logs in → registerForPush()
    ├── Expo Go detected → SKIP (module crashes in Expo Go)
    ├── Request POST_NOTIFICATIONS permission
    ├── getExpoPushTokenAsync({ projectId })
    └── POST /push/register { token, platform }
        └── Retry once after 3s on failure
    │
User logs out → unregisterForPush()
    └── POST /push/unregister { token }
    │
Notification tap → globalThis.__pendingNotification
    └── HomeTabs reads on mount → routes to relevant screen
```

---

## 18. User Role Workflows

### 18.1 Standard User (permissionTier: "Type A")

**Default state** — all features fully enabled.

```
Complete access to:
✅ Sessions    — create, track, review drinking sessions
✅ Rooms       — create and join collaborative rooms
✅ Bars        — explore nearby bars and pubs
✅ Vendors     — browse vendor profiles and offers
✅ Health      — view personal health reports
✅ ChatBot     — ask DrinkBot AI questions
✅ Achievements — earn and view badges
✅ Chat        — DMs, group chats, voice/video calls
```

**Full user journey:**
```
Register → Verify Email → Login
    → Onboarding (first time) → HomeTabs
    │
    Daily workflow:
    ├── Check notifications (badge on tab)
    ├── Browse Explore (cocktails, wines, bars)
    ├── Start drinking session → log drinks → end → review
    ├── Chat with friends → share media → voice/video call
    ├── Join or create room → drink together live
    ├── Post/view stories
    ├── Check health report
    └── Update profile / edit bio / change avatar
```

---

### 18.2 Restricted User (permissionTier: "A-Back")

**Some features disabled by admin.** Exact flags depend on what admin set.

```
Typical A-Back restrictions (admin-configured):
    ├── sessions: false     → FeatureDisabled on Sessions tab
    ├── rooms: false        → FeatureDisabled on Rooms
    ├── healthReport: false → FeatureDisabled on Health tab
    └── All others: true    → still accessible
```

**User experience at disabled feature:**
```
Tap disabled feature
    │
    ▼
FeatureDisabled screen
    ├── Icon + "Feature Unavailable" message
    ├── "Contact support to enable this feature"
    └── Back button
```

---

### 18.3 Premium User (permissionTier: "Premium")

**All standard features enabled** (same as Type A by default). Admin may additionally grant special access or higher limits.

```
Same as Type A but can be configured with:
├── All features: true (same as default)
└── Future: priority features, higher limits, exclusive content
```

---

### 18.4 Banned User (permissionTier: "Banned" OR isBlocked: true)

```
useFeature() returns false for ALL features

User can:
├── Log in (is authenticated)
├── View profile
└── View settings / privacy

User CANNOT:
├── Sessions → FeatureDisabled
├── Rooms → FeatureDisabled
├── Bars → FeatureDisabled
├── Vendors → FeatureDisabled
├── Health → FeatureDisabled
├── ChatBot → FeatureDisabled
├── Achievements → FeatureDisabled
└── Chat → FeatureDisabled (no DMs, groups, or calls)
```

---

### 18.5 Admin User (role: "admin")

```
useFeature() BYPASSES all permission checks
→ All features always return true regardless of permissions object

Admin-only capabilities (via separate App-Admin panel, not this app):
├── View all users
├── Edit user permissions (flip individual feature flags)
├── Change permissionTier (Type A / A-Back / Premium / Banned)
├── Write permissionNote (reason for change)
├── Block/unblock users
├── Activate/deactivate accounts
└── Send test push notifications
```

**Admin user journey in D-App:**
```
Same as standard user BUT:
├── All features always accessible (no FeatureDisabled screens)
├── Can create content without limits
└── No permission tier restrictions
```

---

## 19. Feature Permission System

### How Permissions Are Evaluated

```
useFeature(featureName)
    │
    ├── user.role === 'admin'
    │   └── return true (bypass all)
    │
    ├── user.isBlocked === true OR user.permissionTier === 'Banned'
    │   └── return false (block all)
    │
    └── return user.permissions[featureName] ?? true
         (defaults true if field missing — backward compatible)
```

### Permission Flag Reference

| Flag | Default | Controls |
|---|---|---|
| `sessions` | `true` | SessionScreen, SessionHistoryScreen, SessionDetailsScreen |
| `rooms` | `true` | RoomScreen, RoomCreateScreen |
| `bars` | `true` | BarsScreen, BarsDetailsScreen, VendorDetailScreen |
| `vendors` | `true` | VendorDetailScreen |
| `healthReport` | `true` | HealthReportScreen |
| `chatbot` | `true` | ChatBotScreen (also gated by AsyncStorage toggle) |
| `achievements` | `true` | AchievementsScreen |
| `chat` | `true` | ChatScreen, GroupChatScreen, CallScreen, GroupCreateScreen |

---

## 20. Account Management Workflows

### Change Password
```
PrivacySecurityScreen → "Change Password"
    │
    Modal: Current Password + New Password + Confirm
    │
    PUT /user/change-password  { currentPassword, newPassword }
    ├── Success → "Password updated" toast → close modal
    └── Error   → "Incorrect current password" toast
```

### Manage Active Sessions
```
PrivacySecurityScreen → "Active Sessions"
    │
    GET /user/active-sessions
    → List of: device name, platform, last used, location
    │
    Tap "Remove" on any session
    └── DELETE /user/sessions/{id}
        → That refresh token is revoked
        → Device must re-login
```

### Manage Blocked Users
```
PrivacySecurityScreen → "Blocked Users"
    │
    GET /user/blocked
    │
    Tap "Unblock" → DELETE /user/block/{userId}
    → User re-appears in search results
    → Can send friend requests again
```

### Delete Account
```
PrivacySecurityScreen → "Delete Account"
    │
    Modal: "This is permanent. Enter your password to confirm."
    │
    DELETE /user/account  { password }
    ├── Success → 1-second delay → logout() → LoginScreen
    └── Error   → "Incorrect password" toast
```

### Export Data
```
PrivacySecurityScreen → "Export My Data"
    │
    GET /user/export
    └── Returns user data JSON (console.log only — no download UI yet)
```

---

## 21. Media Upload Workflow

All media follows the same pattern:

```
User selects/records media
    │
    ▼
api.upload{Image/Video/Voice}(uri, [duration])
    └── FormData multipart POST to backend
        └── Backend → Cloudinary storage
            └── Returns { url } or { profileImage }
    │
    ▼
Use returned URL in subsequent API call
    └── e.g. POST /chat/send/{friendId} { imageUri: url }
```

### Media Types & Endpoints
| Media | Endpoint | Used In |
|---|---|---|
| Profile photo | `POST /user/upload-profile-image` | EditProfileScreen |
| Chat image | `POST /chat/upload/image` | ChatScreen, FriendInfoScreen |
| Chat video | `POST /chat/upload/video` | ChatScreen |
| Voice note | `POST /chat/upload/voice` (+ duration) | ChatScreen |
| Story | `POST /stories` (multipart) | AllStoriesScreen |
| Group photo | `POST /chat/upload/image` | GroupCreateScreen, GroupInfoScreen |

---

## 22. Error Handling & Edge Cases

### Network / Backend Cold Start
```
Backend on Render free tier → may be cold (first request slow)
    │
    api.request() → 502/503/504
    └── Auto-retry: up to 3× with exponential backoff
        1s → 2s → 4s
```

### Expo Go Compatibility
```
WebRTC (react-native-webrtc):
    ├── Expo Go detected → webrtcService disabled entirely
    └── Call buttons → show "Not available in Expo Go" message

Push Notifications (expo-notifications):
    ├── Expo Go detected → skip configureNotifications entirely
    └── registerForPush() → no-op in Expo Go
```

### Email Delivery Failure (OTP fallback)
```
POST /auth/register → email delivery fails
    └── Backend returns: { requiresVerification: true, fallbackOtp: '123456' }
        → VerifyEmailScreen receives prefilledOtp
        → Code displayed on-screen to user
        → User can verify without email access
```

### Optimistic Update Rollback
Used in: reactions, favorites, comment likes, notification reads, privacy settings.
```
User taps action
    │
    ├── Immediately update local state (optimistic)
    └── API call
        ├── Success → keep state as-is
        └── Error   → revert state to previous value + toast error
```

### Duplicate Message Prevention
```
Socket may deliver a message already fetched via REST API
    │
    Each incoming socket message:
    └── Check if _id already exists in local messages array
        ├── exists   → discard (no duplicate)
        └── new _id  → append to list
```

### Account Lock on Login
```
loginAttempts >= 5 AND lockUntil > now
    └── Server returns 423 Locked
        → "Your account is temporarily locked. Try again after {lockUntil}" toast
        → Lock auto-clears when lockUntil date passes
```

---

## 23. Complete API Endpoint Reference

### Auth
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/auth/register` | ✗ | Create account |
| POST | `/auth/login` | ✗ | Login, returns tokens |
| POST | `/auth/logout` | ✓ | Revoke refresh token |
| POST | `/auth/refresh-token` | ✗ | Exchange refresh → access token |
| POST | `/auth/verify-email` | ✗ | Confirm OTP |
| POST | `/auth/resend-verification` | ✗ | Re-send OTP |
| POST | `/auth/forgot-password` | ✗ | Send reset OTP |
| POST | `/auth/reset-password` | ✗ | Set new password with OTP |

### User / Profile
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/user/me` | ✓ | Get current user |
| PUT | `/user/profile` | ✓ | Update profile fields |
| POST | `/user/upload-profile-image` | ✓ | Upload profile photo |
| DELETE | `/user/profile-image` | ✓ | Remove profile photo |
| GET | `/user/privacy-settings` | ✓ | Get privacy toggles |
| PUT | `/user/privacy-settings` | ✓ | Update privacy toggles |
| PUT | `/user/change-password` | ✓ | Change password |
| GET | `/user/active-sessions` | ✓ | List login sessions |
| DELETE | `/user/sessions/:id` | ✓ | Revoke login session |
| GET | `/user/blocked` | ✓ | List blocked users |
| POST | `/user/block/:userId` | ✓ | Block user |
| DELETE | `/user/block/:userId` | ✓ | Unblock user |
| GET | `/user/export` | ✓ | Export account data |
| DELETE | `/user/account` | ✓ | Delete account |

### Friends & Search
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/friends` | ✓ | List friends (query: status) |
| GET | `/friends/search` | ✓ | Search users by name |
| POST | `/friends/request/:userId` | ✓ | Send friend request |
| PUT | `/friends/respond/:userId` | ✓ | Accept / decline request |
| DELETE | `/friends/:userId` | ✓ | Remove friend |

### Sessions
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/sessions` | ✓ | Start new session |
| POST | `/sessions/:id/drink` | ✓ | Log a drink |
| PUT | `/sessions/:id/end` | ✓ | End session |
| GET | `/sessions` | ✓ | Get history (paginated) |
| GET | `/sessions/:id` | ✓ | Get single session |
| PUT | `/sessions/:id/edit` | ✓ | Edit completed session |
| DELETE | `/sessions/:id` | ✓ | Delete session |

### Chat (DMs)
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/chat/conversations` | ✓ | All conversations |
| GET | `/chat/messages/:userId` | ✓ | Message history |
| POST | `/chat/send/:userId` | ✓ | Send message |
| POST | `/chat/upload/image` | ✓ | Upload image |
| POST | `/chat/upload/video` | ✓ | Upload video |
| POST | `/chat/upload/voice` | ✓ | Upload voice note |
| PUT | `/chat/messages/:userId/:msgId/read` | ✓ | Mark read |
| PUT | `/chat/messages/:userId/:msgId/react` | ✓ | React to message |
| PUT | `/chat/messages/:userId/:msgId/pin` | ✓ | Pin message |
| PUT | `/chat/messages/:userId/:msgId/edit` | ✓ | Edit message |
| DELETE | `/chat/messages/:userId/:msgId` | ✓ | Delete message |
| POST | `/chat/messages/:userId/:msgId/forward` | ✓ | Forward message |
| GET | `/chat/messages/:userId/unread-count` | ✓ | Unread count (per DM) |
| GET | `/chat/unread-count` | ✓ | Total unread count |
| DELETE | `/chat/messages/:userId` | ✓ | Clear conversation |

### Groups
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/groups` | ✓ | List groups |
| POST | `/groups` | ✓ | Create group |
| GET | `/groups/:id` | ✓ | Get group |
| PUT | `/groups/:id` | ✓ | Update group |
| DELETE | `/groups/:id` | ✓ | Delete group |
| GET | `/groups/:id/messages` | ✓ | Group messages |
| POST | `/groups/:id/messages` | ✓ | Send group message |

### Rooms
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/rooms` | ✓ | Browse public rooms |
| POST | `/rooms` | ✓ | Create room |
| GET | `/rooms/:id` | ✓ | Get room |
| POST | `/rooms/:id/join` | ✓ | Join room |
| POST | `/rooms/:id/leave` | ✓ | Leave room |
| POST | `/rooms/join-by-code` | ✓ | Join by invite code |
| GET | `/rooms/history` | ✓ | Room history |

### Notifications
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/notifications` | ✓ | Get notifications (paginated) |
| GET | `/notifications/unread-count` | ✓ | Badge count |
| PUT | `/notifications/:id/read` | ✓ | Mark one read |
| PUT | `/notifications/read-all` | ✓ | Mark all read |
| DELETE | `/notifications/:id` | ✓ | Delete one |
| DELETE | `/notifications` | ✓ | Delete all |

### Favorites
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/favorites` | ✓ | List favorites (query: type) |
| POST | `/favorites` | ✓ | Add favorite |
| DELETE | `/favorites/:id` | ✓ | Remove favorite |

### Stories
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/stories/friends` | ✓ | All friend stories |
| POST | `/stories` | ✓ | Post story (multipart) |
| POST | `/stories/:ownerId/:storyId/view` | ✓ | Record view |
| DELETE | `/stories/:storyId` | ✓ | Delete story |

### Other
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/bars` | ✓ | List bars |
| GET | `/bars/:id` | ✓ | Bar details |
| GET | `/vendors` | ✓ | List vendors |
| GET | `/health/report` | ✓ | Health report |
| GET | `/drinks/comments/:drinkId` | ✓ | Drink reviews |
| POST | `/drinks/comments/:drinkId` | ✓ | Post review |
| PUT | `/drinks/comments/:drinkId/:commentId/like` | ✓ | Like review |
| POST | `/chatbot` | ✓ | Ask DrinkBot |
| POST | `/push/register` | ✓ | Register push token |
| POST | `/push/unregister` | ✓ | Unregister push token |
| POST | `/push/test` | ✓ | Send test notification |

---

*Generated from full source analysis — DrinkBuddy D-App · June 2026*
