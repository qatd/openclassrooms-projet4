// Entry point: starts the HTTP server.
// Kept apart from app.ts so the tests can import the app without opening a port.
import app from './app';

const PORT = process.env.PORT || 8080;

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
  console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
});
