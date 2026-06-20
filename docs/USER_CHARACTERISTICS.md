# DrinkBuddy — User Characteristics Documentation

> **Source files:** `Drink-Backend/models/User.js` · `src/screens/RegisterScreen.js` · `src/screens/ProfileScreen.js` · `src/screens/EditProfileScreen.js` · `src/screens/PrivacySecurityScreen.js` · `src/context/AuthContext.js`

---

## Table of Contents

1. [Overview](#1-overview)
2. [Registration Requirements](#2-registration-requirements)
3. [Complete User Field Reference](#3-complete-user-field-reference)
   - [Identity](#31-identity)
   - [Profile & Appearance](#32-profile--appearance)
   - [Avatar System](#33-avatar-system)
   - [Interest Tags](#34-interest-tags)
   - [Roles & Permissions](#35-roles--permissions)
   - [Account Status](#36-account-status)
   - [Security & Auth Tokens](#37-security--auth-tokens)
   - [Social Graph](#38-social-graph)
   - [Drinking Stats](#39-drinking-stats)
   - [Preferences](#310-preferences)
   - [Privacy Settings](#311-privacy-settings)
   - [Stories](#312-stories)
   - [Push Notifications](#313-push-notifications)
   - [System Timestamps](#314-system-timestamps)
4. [User Roles](#4-user-roles)
5. [Permission Tiers](#5-permission-tiers)
6. [Feature Permissions](#6-feature-permissions)
7. [Profile Level System](#7-profile-level-system)
8. [Account States](#8-account-states)
9. [Authentication Flow](#9-authentication-flow)

---

## 1. Overview

Every DrinkBuddy user is a single MongoDB document in the `users` collection. The schema covers identity, visual profile, social activity, drinking behaviour, security credentials, and admin-controlled feature access — all in one document.

---

## 2. Registration Requirements

Fields collected during sign-up (`RegisterScreen.js`):

| Field | Input | Validation |
|---|---|---|
| **Full Name** | Text — first + last required | Min 2 words |
| **Email** | Email input | Valid format, unique, auto-lowercased |
| **Password** | Password input | Min 8 chars · must contain uppercase + number |
| **Confirm Password** | Password input | Must match password |
| **Date of Birth** | `YYYY-MM-DD` | Must be **21 years or older** |

Password strength meter: **Weak** (≤2) · **Fair** (3–4) · **Strong** (5–6) scored on length, uppercase, lowercase, digits, special chars.

After registration the user receives an email verification code and **cannot log in until verified**.

---

## 3. Complete User Field Reference

### 3.1 Identity

| Field | Type | Notes |
|---|---|---|
| `firstName` | String | Required · max 50 chars |
| `lastName` | String | Required · max 50 chars |
| `fullName` | String | Auto-computed: `firstName + " " + lastName` on save |
| `email` | String | Required · unique · lowercase · trimmed |
| `password` | String | bcrypt-hashed · min 8 chars · **never returned in API responses** |
| `googleId` | String | Set when user signs up via Google OAuth (sparse index) |
| `dateOfBirth` | Date | Used to enforce 21+ age gate |
| `age` | Number | Min 18 (stored separately from DOB) |
| `username` | —  | Derived for display: `email.split('@')[0]`, prefixed with `@` |

---

### 3.2 Profile & Appearance

| Field | Type | Default | Notes |
|---|---|---|---|
| `profileImage` | String | `null` | URL or relative path to uploaded photo |
| `profileImagePublicId` | String | `null` | CDN/storage public ID for deletion |
| `coverImage` | String | `null` | Banner/cover photo URL |
| `coverImagePublicId` | String | `null` | CDN/storage public ID |
| `bio` | String | `""` | User-written description · max 500 chars |
| `location` | String | `""` | Free-text city / region |

> **Photo vs Avatar:** A user can have either a custom photo (`profileImage`) **or** an emoji avatar (see §3.3). Picking a new avatar automatically removes the photo, and uploading a photo clears the avatar selection.

---

### 3.3 Avatar System

Used when the user prefers an emoji character over a real photo.

| Field | Type | Max Length | Example |
|---|---|---|---|
| `avatarId` | String | 32 | `"wizard"` |
| `avatarEmoji` | String | 8 | `"🧙"` |
| `avatarColor` | String | 16 | `"#8B5CF6"` |
| `avatarName` | String | 32 | `"The Wizard"` |

The avatar color is also used as the hero accent color on the Profile screen. Avatars are chosen from a pre-defined catalog (`src/constants/avatars.js`).

---

### 3.4 Interest Tags

Up to **8 tags** per user, selected from the preset list or typed freely.

**Available Preset Tags:**
`Wine` · `Beer` · `Cocktails` · `Whiskey` · `Craft Beer` · `Vodka` · `Gin` · `Rum` · `Tequila` · `Music` · `Party` · `Live Shows` · `Pubs` · `Clubs` · `Chill` · `Social` · `Foodie` · `Travel`

Stored as `interestTags: [String]` — shown as colored chips on the profile card.

---

### 3.5 Roles & Permissions

#### Role
```
role: "user" | "admin"   (default: "user")
```

#### Feature Permission Flags (all Boolean, default `true`)

| Permission Key | What It Controls |
|---|---|
| `permissions.sessions` | Create and track personal drinking sessions |
| `permissions.rooms` | Create rooms and invite friends to join |
| `permissions.bars` | Browse nearby bars and pubs |
| `permissions.vendors` | View vendor profiles, products, and offers |
| `permissions.healthReport` | Access health reports and drink-safety tips |
| `permissions.chatbot` | Use the DrinkBot AI assistant |
| `permissions.achievements` | Earn and view achievement badges |
| `permissions.chat` | Real-time DMs, group chats, and voice/video calls |

All permissions default to `true` (full access). Admins can disable individual features per user. When disabled, the app shows a "Feature Disabled" screen instead of the locked feature.

#### Permission Metadata

| Field | Type | Default | Notes |
|---|---|---|---|
| `permissionTier` | String | `"Type A"` | Admin label for this user's access tier |
| `permissionNote` | String | `""` | Free-form admin note explaining any changes · max 500 chars |

---

### 3.6 Account Status

| Field | Type | Default | Notes |
|---|---|---|---|
| `isEmailVerified` | Boolean | `false` | Must be `true` before user can log in |
| `isActive` | Boolean | `true` | Soft-deactivation flag |
| `isBlocked` | Boolean | `false` | Admin-set hard block |
| `blockedReason` | String | — | Reason text shown or stored when blocked |
| `isLocked` *(virtual)* | Boolean | — | `true` when `lockUntil > now` (computed, not stored) |

---

### 3.7 Security & Auth Tokens

| Field | Type | Visibility | Notes |
|---|---|---|---|
| `emailVerificationToken` | String | `select: false` | OTP/token for email confirmation |
| `emailVerificationExpires` | Date | `select: false` | Expiry for verification token |
| `passwordResetToken` | String | `select: false` | Token for forgot-password flow |
| `passwordResetExpires` | Date | `select: false` | Expiry for reset token |
| `passwordResetAttempts` | Number | `select: false` | Guards against brute-force |
| `loginOTP.code` | String | — | One-time code for OTP login |
| `loginOTP.expires` | Date | — | Expiry for OTP |
| `loginOTP.attempts` | Number | — | Default 0 |
| `refreshTokens` | Array | — | `[{ token, device, createdAt }]` — one entry per active device session |
| `loginAttempts` | Number | — | Increments on failed password · resets on success |
| `lockUntil` | Date | — | Account locked until this date after too many failed logins |
| `lastLogin` | Date | — | Timestamp of most recent successful login |

**Lock policy:** After `MAX_LOGIN_ATTEMPTS` (default 5) failures, `lockUntil` is set to `now + ACCOUNT_LOCK_TIME` (default 2 hours).

---

### 3.8 Social Graph

#### Friends List
```js
friends: [{
  user:    ObjectId  // ref → User
  status:  "pending" | "accepted" | "declined"
  addedAt: Date
}]
```

- **pending** — friend request sent, waiting for response  
- **accepted** — mutual friends  
- **declined** — request was declined  

The profile shows the count of `accepted` friends only.

#### Blocked Users
```js
blockedUsers: [ObjectId]   // ref → User
```
Blocking a user removes them from the friends list and prevents messages/calls.

---

### 3.9 Drinking Stats

Auto-updated by the backend as the user logs sessions and drinks.

| Field | Type | Default | Notes |
|---|---|---|---|
| `drinkingStats.totalSessions` | Number | `0` | Lifetime session count |
| `drinkingStats.totalDrinks` | Number | `0` | Lifetime drink count |
| `drinkingStats.favoriteAlcohol` | String | `""` | Most logged drink type |
| `drinkingStats.lastSession` | Date | — | Timestamp of most recent session |
| `drinkingStats.averageRating` | Number | `0` | Average user-given session rating (0–5) |

These power the **Profile Level** system (see §7).

---

### 3.10 Preferences

| Field | Type | Default | Notes |
|---|---|---|---|
| `preferences.drinkTypes` | `[String]` | `[]` | Preferred drink categories |
| `preferences.socialLevel` | String | `"Social"` | Displayed as subtitle on profile (e.g. "Wine Enthusiast", "Party Animal") |
| `preferences.notifications.friendRequests` | Boolean | `true` | Notify on new friend requests |
| `preferences.notifications.messages` | Boolean | `true` | Notify on new messages |
| `preferences.notifications.sessions` | Boolean | `true` | Notify on session-related events |

---

### 3.11 Privacy Settings

Managed in `PrivacySecurityScreen.js` and stored via `/user/privacy/settings` API.

| Field | Type | Default | Notes |
|---|---|---|---|
| `privacySettings.readReceipts` | Boolean | `true` | Show read receipts in chats |
| `privacySettings.locationSharing` | Boolean | `false` | Share live location with friends |

---

### 3.12 Stories

Instagram-style 24-hour stories attached to the user's profile.

```js
stories: [{
  mediaUrl:  String               // image or video URL
  mediaType: "image" | "video"
  publicId:  String               // CDN ID for deletion
  caption:   String               // optional text overlay
  viewers:   [ObjectId]           // users who viewed this story
  createdAt: Date
  expiresAt: Date                 // typically createdAt + 24h
}]
```

---

### 3.13 Push Notifications

One entry per signed-in device.

```js
pushTokens: [{
  token:    String                          // Expo push token
  platform: "ios" | "android" | "web"
  addedAt:  Date
  lastUsed: Date
}]
```

Tokens are registered on login and unregistered on logout (unregistration skipped in Expo Go).

---

### 3.14 System Timestamps

Added automatically by Mongoose `timestamps: true`.

| Field | Type |
|---|---|
| `createdAt` | Date |
| `updatedAt` | Date |

---

## 4. User Roles

| Role | Description |
|---|---|
| `user` | Standard app user — subject to permission flags |
| `admin` | Full access — can manage users, permissions, content |

---

## 5. Permission Tiers

Admins can label users with a `permissionTier` string to group access levels. Examples from the codebase:

| Tier | Intended Use |
|---|---|
| `Type A` *(default)* | Standard full-access user |
| `A-Back` | Reduced / back-tier access |
| `Premium` | Elevated / premium user |
| *(custom)* | Any string up to 32 chars |

The tier label is purely informational — actual feature access is controlled by the individual boolean flags in `permissions`.

---

## 6. Feature Permissions

Summary of what each permission controls in the app:

| Permission | Screens Affected | Disabled Behaviour |
|---|---|---|
| `sessions` | SessionScreen, SessionHistoryScreen, SessionDetailsScreen | Feature disabled screen |
| `rooms` | RoomScreen, RoomCreateScreen | Feature disabled screen |
| `bars` | BarsScreen, BarsDetailsScreen | Feature disabled screen |
| `vendors` | VendorDetailScreen | Feature disabled screen |
| `healthReport` | HealthReportScreen | Feature disabled screen |
| `chatbot` | ChatBotScreen | Feature disabled screen |
| `achievements` | AchievementsScreen | Feature disabled screen |
| `chat` | ChatScreen, GroupChatScreen, CallScreen | Feature disabled screen |

All checks use the `useFeature(permissionKey)` hook.

---

## 7. Profile Level System

Levels are derived from `drinkingStats.totalSessions` — **not stored**, computed in the UI.

```
Level = min(10,  floor(totalSessions / 5) + 1)
```

| Sessions | Level |
|---|---|
| 0–4 | Level 1 |
| 5–9 | Level 2 |
| 10–14 | Level 3 |
| 15–19 | Level 4 |
| 20–24 | Level 5 |
| 25–29 | Level 6 |
| 30–34 | Level 7 |
| 35–39 | Level 8 |
| 40–44 | Level 9 |
| 45+ | Level 10 (max) |

**XP bar** shows progress to next level:
```
xpPercent = (totalSessions % 5) × 20
sessionsToNextLevel = 5 - (totalSessions % 5)
```

---

## 8. Account States

A user document can be in one of these states:

| State | Conditions | User Experience |
|---|---|---|
| **Unverified** | `isEmailVerified: false` | Cannot log in — must enter OTP from email |
| **Active** | `isEmailVerified: true`, `isActive: true`, `isBlocked: false` | Full normal access |
| **Locked** | `lockUntil > now` | Cannot log in until lock expires (max 5 failed attempts → 2-hour lock) |
| **Inactive** | `isActive: false` | Soft-disabled — treated as blocked |
| **Blocked** | `isBlocked: true` | Hard-blocked by admin — cannot access app |

---

## 9. Authentication Flow

```
Register
  → email + password + dateOfBirth (21+) → OTP sent
  → VerifyEmailScreen → OTP confirmed → isEmailVerified = true

Login
  → email + password → accessToken + refreshToken stored in AsyncStorage
  → AuthContext.checkAuth() verifies token with GET /auth/me on app launch
  → Token expires → auto-refresh using refreshToken
  → Refresh fails → onSessionExpired() fires → forced logout

Logout
  → Expo push token unregistered (non-Expo-Go only)
  → Socket disconnected
  → POST /auth/logout → refreshToken revoked on backend
  → AsyncStorage tokens cleared
```

---

*Generated from source — last updated June 2026*
