# Clear Old Storage Data

If you're still experiencing login redirect issues, the old Redux persist data might be causing conflicts.

## Clear LocalStorage

Open your browser console (F12) and run:

```javascript
// Clear all auth-related storage
localStorage.removeItem('persist:auth');
localStorage.removeItem('persist:root');

// Or clear everything
localStorage.clear();

// Then reload the page
window.location.reload();
```

## Or manually in Application tab:

1. Open DevTools (F12)
2. Go to "Application" tab
3. Expand "Local Storage" in the left sidebar
4. Click on your domain (e.g., localhost:3000)
5. Find and delete `persist:auth` key
6. Reload the page

## Then try logging in again

The persisted state was using the old structure with "token" which no longer exists, causing state hydration issues.
