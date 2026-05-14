const passport = require("passport");
const { Strategy: GoogleStrategy } = require("passport-google-oauth20");
const { dynamoDB } = require("./aws");
const { PutCommand, GetCommand } = require("@aws-sdk/lib-dynamodb");

passport.use(new GoogleStrategy({
  clientID: process.env.GOOGLE_CLIENT_ID,
  clientSecret: process.env.GOOGLE_CLIENT_SECRET,
  callbackURL: "/api/auth/google/callback",
}, async (accessToken, refreshToken, profile, done) => {
  try {
    const email = profile.emails[0].value;
    const existing = await dynamoDB.send(new GetCommand({ TableName: "Users", Key: { email } }));

    if (!existing.Item) {
      await dynamoDB.send(new PutCommand({
        TableName: "Users",
        Item: {
          email,
          name: profile.displayName,
          profilePic: profile.photos?.[0]?.value || null,
          googleId: profile.id,
          createdAt: new Date().toISOString(),
        }
      }));
    }

    return done(null, { email, name: profile.displayName, profilePic: profile.photos?.[0]?.value });
  } catch (err) {
    return done(err, null);
  }
}));

passport.serializeUser((user, done) => done(null, user));
passport.deserializeUser((user, done) => done(null, user));

module.exports = passport;
