# Step Tracker

Track your daily steps, simply.

Step Tracker is a web app for logging your daily step count by hand and seeing how you are doing over time. Try it at [steptracker.appforia.net](https://steptracker.appforia.net/).

## Features

- **Dashboard:** log steps for today or a past date, with progress toward a 10,000 step goal, your day streak, daily average and weekly total.
- **Trends:** a chart of your steps over the last 7 days, this month, 3 months or 6 months.
- **History:** view, edit and delete past entries.
- Sign in with Google.

## Built with

- [Angular](https://angular.dev/) 22 and [Ionic](https://ionicframework.com/) 8
- [Firebase](https://firebase.google.com/) Authentication, Firestore and Hosting
- [Chart.js](https://www.chartjs.org/) with [ng2-charts](https://github.com/valor-software/ng2-charts)

## Getting started

You need Node.js 22.22.3+, 24.15+ or 26+, and your own Firebase project.

1. Clone the repository and install dependencies:

   ```
   git clone https://github.com/israel-dryer/step-tracker.git
   cd step-tracker
   npm install
   ```

2. In the [Firebase console](https://console.firebase.google.com/), create a project, add a web app, enable Google sign-in under Authentication, and create a Firestore database.

3. Replace the `firebase` settings in `src/environments/environment.ts` and `src/environments/environment.prod.ts` with your own.

4. Set Firestore security rules so that signed-in users can only read and write their own entries. Entries are stored in the `steps` collection, and each one has a `userId` field with its owner's ID.

5. Start the app and open http://localhost:4200:

   ```
   npm start
   ```

## Scripts

| Command | Description |
|---|---|
| `npm start` | Run the development server |
| `npm run build` | Build for production into `www` |
| `npm run lint` | Run ESLint |

## Deploying

Set your own project ID in `.firebaserc`, then build and deploy with the [Firebase CLI](https://firebase.google.com/docs/cli):

```
npm run build
firebase deploy --only hosting
```

## License

[MIT](LICENSE)
