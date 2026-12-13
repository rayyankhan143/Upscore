// ============================================================
//  UPSCORE SETTINGS — edit this file to update the website.
//  Change the text between the quotes, save, and push to main.
// ============================================================

window.UPSCORE = {
  // Your weekly live class
  classDay: "Every Sunday",                  // e.g. "Every Saturday"
  classTime: "5:00 PM (your local time)",    // e.g. "4:00 PM PKT / 7:00 AM EST"
  classLength: "1 hour",
  // Optional: the time zone of classTime, e.g. "Asia/Karachi" or "America/New_York".
  // The countdown and "Add to calendar" use it to show the right time for every student.
  // Leave "" if classTime is meant as each student's own local time.
  classTimeZone: "",
  // Paste your Google Meet or Zoom link here. Leave "" to show "link coming soon".
  classLink: "",
  // Optional: a Google Form link for class reminders. Leave "" to use Upscore's own
  // reminder list instead (students type their email; you see the list at /admin).
  reminderFormLink: "",

  // Your YouTube channel link, e.g. "https://www.youtube.com/@upscore"
  youtubeChannel: "",

  // Your latest YouTube Shorts (newest first, up to 4 show on the homepage).
  // For each Short, paste its ID: the part after "/shorts/" in the link.
  // Example: https://youtube.com/shorts/AbC123xyz  ->  id: "AbC123xyz"
  shorts: [
    { id: "", title: "The 10-second trick for linear equations" },
    { id: "", title: "Stop losing points on comma questions" },
    { id: "", title: "How to read SAT passages faster" },
    { id: "", title: "Desmos hack every SAT student needs" },
  ],
};
