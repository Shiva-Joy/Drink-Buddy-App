# Session Screen - Quick Guide

## Overview
Real-time drinking session tracker with counter, timer, BAC estimation, and rating system.

---

## 🎯 Key Features

### Active Session
- **Drink Counter**: Swipe left/right to adjust (starts at 1)
- **Live Timer**: Real-time HH:MM:SS display
- **BAC Estimate**: `(drinks × 0.02) - (hours × 0.015)`
- **End Session**: Tap X button to finish

### Rating & Save
- **Summary**: Shows total drinks + duration
- **Rating**: 1-5 stars (required)
- **Notes**: Optional text input
- **Save**: Stores to backend + updates user stats

---

## 🎨 UI Layout

### Active View
```
┌─────────────────────────┐
│ [←] [ACTIVE 🟠] [X]    │ Header
├─────────────────────────┤
│      Wine/Brand         │ Drink Name
│                         │
│    ╭─────────╮         │
│    │    3    │         │ Counter Circle
│    │ DRINKS  │         │ (swipeable)
│    ╰─────────╯         │
│                         │
│ Swipe left/right        │ Hint
├─────────────────────────┤
│ ⏱️ 01:23:45 │ 🛡️ 0.04% │ Stats
│   ELAPSED   │  EST. BAC │
└─────────────────────────┘
```

### Rating View
```
┌─────────────────────────┐
│ [←] Session Complete    │
├─────────────────────────┤
│  🍷 3    │   ⏱️ 1:23   │ Summary
│ drinks   │  duration    │
├─────────────────────────┤
│ RATE YOUR EXPERIENCE    │
│  ⭐ ⭐ ⭐ ⭐ ⭐         │ Stars
│      Good               │
├─────────────────────────┤
│ [Add notes...]          │ Notes
├─────────────────────────┤
│   [Save Session]        │ Button
└─────────────────────────┘
```

---

## 🔄 User Flow

```
Start → Active Session → End → Rate → Save → Success
         ↓ swipe                ↓ tap   ↓ tap
      adjust count           1-5 ⭐    notes
```

---

## 💾 Data Saved

```javascript
{
  startTime: "2026-04-14T20:30:00Z",
  endTime: "2026-04-14T22:15:00Z",
  drinkCount: 3,
  alcoholType: "Wine",
  alcoholName: "Cabernet",
  duration: 105,  // minutes
  rating: 4,
  experience: "Good",
  notes: "Great evening"
}
```

---

## 🎭 Animations

| Action | Effect |
|--------|--------|
| Swipe | Counter scales + ripple |
| Active | Glow breathing (2.5s loop) |
| Rate | Star bounce on select |
| Save | Success icon fade-in |

---

## 🔧 Technical

### API
- **Endpoint**: `POST /sessions/save`
- **Auth**: Required (Bearer token)
- **Updates**: User stats (totalSessions, totalDrinks)

### State
```javascript
count: number        // Drink count
startedAt: Date      // Session start
endedAt: Date        // Session end
rating: 0-5          // User rating
notes: string        // Optional notes
```

### Gestures
- **Swipe Right** (>50pt): +1 drink
- **Swipe Left** (<-50pt): -1 drink (min 0)

---

## ⚠️ Important Notes

1. **BAC is an estimate** - Simplified formula, not medical advice
2. **Rating required** - Can't save without rating
3. **Timer auto-starts** - Begins when screen loads
4. **Auto-redirect** - Returns after 1.5s on success

---

## 📱 Related Screens

- **SessionHistoryScreen**: View past sessions
- **SessionDetailsScreen**: View session details
- **HomeTabs**: Navigate to session tracker

---

## 🎨 Design Tokens

```javascript
Colors:
  Primary: #FF9F43 (Orange)
  Background: #1A1D29 (Dark)
  Timer: #6EE7B7 (Green)
  BAC: #3B82F6 (Blue)

Sizes:
  Counter: 240pt diameter
  Stars: 56pt × 56pt
  Icons: 24-28pt

Fonts:
  Counter: 96pt extrabold
  Stats: 28pt extrabold
  Labels: 11-13pt medium
```

---

## 🚀 Quick Start

```javascript
// Navigate to session
<SessionScreen 
  drinkType="Wine"
  brand="Cabernet Sauvignon"
  onBack={() => navigation.goBack()}
/>
```

---

**File**: `DB/src/screens/SessionScreen.js`  
**Status**: ✅ Production Ready  
**Last Updated**: April 14, 2026
