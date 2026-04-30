const { GoogleGenAI } = require("@google/genai");

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

// Track login attempts per IP
const loginAttempts = {};

// 200+ known disposable/temp email domains
const BLOCKED_DOMAINS = new Set([
  "mailinator.com", "tempmail.com", "guerrillamail.com", "yopmail.com",
  "throwam.com", "trashmail.com", "sharklasers.com", "guerrillamailblock.com",
  "grr.la", "guerrillamail.info", "guerrillamail.biz", "guerrillamail.de",
  "guerrillamail.net", "guerrillamail.org", "spam4.me", "10minutemail.com",
  "10minutemail.net", "10minutemail.org", "10minemail.com", "minutemail.com",
  "dispostable.com", "mailnull.com", "spamgourmet.com", "spamgourmet.net",
  "spamgourmet.org", "spamgourmet.me", "spamspot.com", "spamthisplease.com",
  "fakeinbox.com", "mailnew.com", "maildrop.cc", "mailnesia.com",
  "mailnull.com", "spamfree24.org", "spamfree24.de", "spamfree24.eu",
  "spamfree24.info", "spamfree24.net", "spamfree24.com", "spamfree.eu",
  "spamgob.com", "spamhereplease.com", "spamhole.com", "spamify.com",
  "spaminator.de", "spamkill.info", "spaml.com", "spaml.de",
  "spammotel.com", "spamoff.de", "spamslicer.com", "spamstack.net",
  "spamthis.co.uk", "spamtroll.net", "spamwc.de", "spamwc.net",
  "spamwc.org", "spamwc.com", "spamzilla.com", "spamzilla.de",
  "throwam.com", "throwaway.email", "throwam.net", "throwam.org",
  "temp-mail.org", "temp-mail.io", "tempail.com", "tempemail.co",
  "tempemail.com", "tempemail.net", "tempinbox.com", "tempinbox.co.uk",
  "tempmail.de", "tempmail.eu", "tempmail.it", "tempmail.net",
  "tempmail.us", "tempr.email", "tempalias.com", "temporaryemail.net",
  "temporaryemail.us", "temporaryforwarding.com", "temporaryinbox.com",
  "temporarymail.org", "tempsky.com", "tempthe.net", "tempymail.com",
  "thankyou2010.com", "thisisnotmyrealemail.com", "throwam.com",
  "trbvm.com", "tradermail.info", "trash-mail.at", "trash-mail.com",
  "trash-mail.de", "trash-mail.io", "trash-mail.me", "trash-mail.net",
  "trash2009.com", "trash2010.com", "trash2011.com", "trashdevil.com",
  "trashdevil.de", "trashemail.de", "trashmail.at", "trashmail.com",
  "trashmail.io", "trashmail.me", "trashmail.net", "trashmail.org",
  "trashmail.xyz", "trashmailer.com", "trashme.com", "trashtipper.com",
  "trbvm.com", "trbvn.com", "trbvo.com", "trbvp.com",
  "discard.email", "discardmail.com", "discardmail.de", "discardmail.eu",
  "discardmail.info", "discardmail.net", "discardmail.org",
  "dodgit.com", "dodgit.org", "dontreg.com", "dontsendmespam.de",
  "drdrb.com", "drdrb.net", "dump-email.info", "dumpandfuck.com",
  "dumpmail.de", "dumpyemail.com", "e4ward.com", "email60.com",
  "emailias.com", "emailigo.com", "emailinfive.com", "emailisvalid.com",
  "emailmiser.com", "emailsensei.com", "emailtemporanea.com",
  "emailtemporanea.net", "emailtemporanea.org", "emailthe.net",
  "emailtmp.com", "emailwarden.com", "emailx.at.hm", "emailxfer.com",
  "emz.net", "enterto.com", "ephemail.net", "etranquil.com",
  "etranquil.net", "etranquil.org", "evopo.com", "explodemail.com",
  "express.net.ua", "eyepaste.com", "fakeinbox.com", "fakeinbox.net",
  "fakeinbox.org", "fakemailgenerator.com", "fastacura.com",
  "fastchevy.com", "fastchrysler.com", "fastkawasaki.com",
  "fastmazda.com", "fastmitsubishi.com", "fastnissan.com",
  "fastsubaru.com", "fastsuzuki.com", "fasttoyota.com",
  "fastyamaha.com", "filzmail.com", "fixmail.tk", "fizmail.com",
  "fleckens.hu", "frapmail.com", "freundin.de", "front14.org",
  "fuckingduh.com", "fudgerub.com", "fux0ringduh.com", "garliclife.com",
  "gehensiemirnichtaufdensack.de", "get1mail.com", "get2mail.fr",
  "getairmail.com", "getmails.eu", "getonemail.com", "getonemail.net",
  "gishpuppy.com", "gmal.com", "gmial.com", "goemailgo.com",
  "gotmail.com", "gotmail.net", "gotmail.org", "gowikibooks.com",
  "gowikicampus.com", "gowikicars.com", "gowikifilms.com",
  "gowikigames.com", "gowikimusic.com", "gowikinetwork.com",
  "gowikitravel.com", "gowikitv.com", "grandmamail.com",
  "grandmasmail.com", "great-host.in", "greensloth.com",
  "gsrv.co.uk", "gustr.com", "h.mintemail.com", "haltospam.com",
  "harakirimail.com", "hartbot.de", "hatespam.org", "herp.in",
  "hidemail.de", "hidzz.com", "hmamail.com", "hopemail.biz",
  "ieatspam.eu", "ieatspam.info", "ieh-mail.de", "ihateyoualot.info",
  "iheartspam.org", "imails.info", "inbax.tk", "inbox.si",
  "inboxalias.com", "inboxclean.com", "inboxclean.org", "inboxstore.me",
  "incognitomail.com", "incognitomail.net", "incognitomail.org",
  "inoutmail.de", "inoutmail.eu", "inoutmail.info", "inoutmail.net",
  "insorg-mail.info", "instant-mail.de", "instantemailaddress.com",
  "instantlyemail.com", "ip6.li", "ipoo.org", "irish2me.com",
  "iwi.net", "jetable.com", "jetable.fr.nf", "jetable.net",
  "jetable.org", "jnxjn.com", "jourrapide.com", "jsrsolutions.com",
  "junk.to", "justemail.net", "kasmail.com", "kaspop.com",
  "killmail.com", "killmail.net", "klassmaster.com", "klassmaster.net",
  "klassmaster.org", "klzlk.com", "koszmail.pl", "kurzepost.de",
  "letthemeatspam.com", "lhsdv.com", "lifebyfood.com", "link2mail.net",
  "litedrop.com", "lol.ovpn.to", "lolfreak.net", "lookugly.com",
  "lortemail.dk", "lr78.com", "lroid.com", "lukop.dk",
  "m21.cc", "mail-filter.com", "mail-temporaire.fr", "mail.by",
  "mail.mezimages.net", "mail.zp.ua", "mail1a.de", "mail21.cc",
  "mail2rss.org", "mail333.com", "mailbidon.com", "mailbiz.biz",
  "mailblocks.com", "mailbucket.org", "mailcat.biz", "mailcatch.com",
  "mailde.de", "mailde.info", "maildrop.cc", "maileater.com",
  "mailed.ro", "mailexpire.com", "mailf5.com", "mailfall.com",
  "mailfree.de", "mailfreeonline.com", "mailguard.me", "mailhazard.com",
  "mailhazard.us", "mailimate.com", "mailin8r.com", "mailinater.com",
  "mailinator.net", "mailinator.org", "mailinator.us", "mailinator2.com",
  "mailincubator.com", "mailismagic.com", "mailme.ir", "mailme.lv",
  "mailme24.com", "mailmetrash.com", "mailmoat.com", "mailnew.com",
  "mailnull.com", "mailorg.org", "mailpick.biz", "mailproxsy.com",
  "mailquack.com", "mailrock.biz", "mailscrap.com", "mailseal.de",
  "mailshell.com", "mailsiphon.com", "mailslapping.com", "mailslite.com",
  "mailsoul.com", "mailtome.de", "mailtothis.com", "mailtrash.net",
  "mailtv.net", "mailtv.tv", "mailzilla.com", "mailzilla.org",
  "makemetheking.com", "manifestgenerator.com", "manybrain.com",
  "mbx.cc", "mega.zik.dj", "meinspamschutz.de", "meltmail.com",
  "messagebeamer.de", "mezimages.net", "mfsa.ru", "mierdamail.com",
  "migumail.com", "mindless.com", "mintemail.com", "misterpinball.de",
  "mmmmail.com", "moakt.cc", "moakt.co", "moakt.com", "moakt.ws",
  "moburl.com", "moncourrier.fr.nf", "monemail.fr.nf", "monmail.fr.nf",
  "monumentmail.com", "mox.pp.ua", "mt2009.com", "mt2014.com",
  "mt2015.com", "mx0.wwwnew.eu", "my10minutemail.com", "myalias.pw",
  "mycleaninbox.net", "myemailboxy.com", "mymail-in.net", "mymailoasis.com",
  "mynetstore.de", "mypacks.net", "mypartyclip.de", "myphantomemail.com",
  "mysamp.de", "myspaceinc.com", "myspaceinc.net", "myspaceinc.org",
  "myspacepimpedup.com", "myspamless.com", "mytemp.email", "mytempemail.com",
  "mytempmail.com", "mytrashmail.com", "nabuma.com", "neomailbox.com",
  "nepwk.com", "nervmich.net", "nervtmich.net", "netmails.com",
  "netmails.net", "netzidiot.de", "neverbox.com", "nice-4u.com",
  "nincsmail.com", "nnh.com", "no-spam.ws", "noblepioneer.com",
  "nobulk.com", "noclickemail.com", "nogmailspam.info", "nomail.pw",
  "nomail.xl.cx", "nomail2me.com", "nomorespamemails.com", "nonspam.eu",
  "nonspammer.de", "noref.in", "nospam.ze.tc", "nospam4.us",
  "nospamfor.us", "nospammail.net", "nospamthanks.info", "notmailinator.com",
  "nowmymail.com", "nwldx.com", "objectmail.com", "obobbo.com",
  "odnorazovoe.ru", "oneoffemail.com", "onewaymail.com", "onlatedotcom.info",
  "online.ms", "oopi.org", "opentrash.com", "ordinaryamerican.net",
  "otherinbox.com", "ourklips.com", "outlawspam.com", "ovpn.to",
  "owlpic.com", "pancakemail.com", "paplease.com", "pcusers.otherinbox.com",
  "pepbot.com", "pfui.ru", "pimpedupmyspace.com", "pjjkp.com",
  "plexolan.de", "poczta.onet.pl", "politikerclub.de", "poofy.org",
  "pookmail.com", "postacı.com", "privacy.net", "privatdemail.net",
  "proxymail.eu", "prtnx.com", "prtz.eu", "pubmail.io",
  "punkass.com", "putthisinyourspamdatabase.com", "pwrby.com",
  "qq.com", "quickinbox.com", "quickmail.nl", "rcpt.at",
  "reallymymail.com", "receivespam.com", "recursor.net", "recyclemail.dk",
  "regbypass.com", "regbypass.comsafe-mail.net", "rejectmail.com",
  "reliable-mail.com", "rhyta.com", "rklips.com", "rmqkr.net",
  "royal.net", "rppkn.com", "rtrtr.com", "s0ny.net",
  "safe-mail.net", "safersignup.de", "safetymail.info", "safetypost.de",
  "sandelf.de", "saynotospams.com", "schafmail.de", "schrott-email.de",
  "secretemail.de", "secure-mail.biz", "selfdestructingmail.com",
  "sendspamhere.com", "senseless-entertainment.com", "services391.com",
  "sharklasers.com", "shieldedmail.com", "shiftmail.com", "shitmail.de",
  "shitmail.me", "shitmail.org", "shitware.nl", "shmeriously.com",
  "shortmail.net", "sibmail.com", "sinnlos-mail.de", "skeefmail.com",
  "slapsfromlastnight.com", "slaskpost.se", "slave-auctions.net",
  "slopsbox.com", "slushmail.com", "smashmail.de", "smellfear.com",
  "smwg.info", "snakemail.com", "sneakemail.com", "sneakmail.de",
  "snkmail.com", "sofimail.com", "sofort-mail.de", "sogetthis.com",
  "soisz.com", "solar-impact.pro", "solopilotos.com", "solvemail.info",
  "soodonims.com", "spam.la", "spam.mn", "spam.org.tr",
  "spam.su", "spam4.me", "spamavert.com", "spambob.com",
  "spambob.net", "spambob.org", "spambog.com", "spambog.de",
  "spambog.ru", "spambox.info", "spambox.irishspringrealty.com",
  "spambox.us", "spamcannon.com", "spamcannon.net", "spamcero.com",
  "spamcon.org", "spamcorptastic.com", "spamcowboy.com", "spamcowboy.net",
  "spamcowboy.org", "spamday.com", "spamex.com", "spamfree.eu",
  "spamfree24.com", "spamfree24.de", "spamfree24.eu", "spamfree24.info",
  "spamfree24.net", "spamfree24.org", "spamgob.com", "spamhereplease.com",
  "yopmail.fr", "yopmail.net", "cool.fr.nf", "jetable.fr.nf",
  "nospam.ze.tc", "nomail.xl.cx", "mega.zik.dj", "speed.1s.fr",
  "courriel.fr.nf", "moncourrier.fr.nf", "monemail.fr.nf", "monmail.fr.nf",
  "zoemail.net", "zoemail.org", "zoemail.com", "zomg.info",
]);

// Fake email pattern check — sirf clearly random strings block karo
const isFakeEmailPattern = (local) => {
  // Only block purely numeric usernames like 123456789
  if (/^\d{6,}$/.test(local)) return true;
  // Block very long random alphanumeric with no vowels (e.g. xhd72kqpz)
  const vowels = (local.match(/[aeiou]/g) || []).length;
  if (local.length >= 10 && vowels === 0) return true;
  return false;
};

// Weak password check
const WEAK_PASSWORDS = new Set([
  "123456", "password", "123456789", "12345678", "12345", "1234567",
  "qwerty", "abc123", "111111", "123123", "admin", "letmein",
  "welcome", "monkey", "dragon", "master", "sunshine", "princess",
  "password1", "iloveyou", "1234", "000000", "pass", "test",
]);

const MODELS = ["gemini-2.5-flash", "gemini-2.0-flash-lite", "gemini-flash-latest"];

const generateWithFallback = async (prompt) => {
  for (const model of MODELS) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: { responseMimeType: "application/json" },
      });
      return response.text;
    } catch (err) {
      console.warn(`Model ${model} failed:`, err.message?.slice(0, 60));
    }
  }
  return null;
};

// AI se file analyze karwao
exports.analyzeFile = async (req, res, next) => {
  try {
    const file = req.file;
    if (!file) return next();
    const { originalname: fileName, mimetype: mimeType, size } = file;
    const ext = fileName.slice(fileName.lastIndexOf(".")).toLowerCase();
    const sizeKB = (size / 1024).toFixed(2);
    const prompt = `Security analyst: is this file suspicious?
Name: ${fileName}, MIME: ${mimeType}, Ext: ${ext}, Size: ${sizeKB}KB
Check: extension mismatch, double extensions, suspicious names.
Respond ONLY: {"isSuspicious": true/false, "reason": "short or null"}`;
    const text = await generateWithFallback(prompt);
    if (text) {
      try {
        const result = JSON.parse(text);
        if (result.isSuspicious) return res.status(400).json({ error: `🚨 Suspicious file: ${result.reason}` });
      } catch {}
    }
    next();
  } catch (err) {
    console.error("File analysis error:", err.message);
    next();
  }
};

// Fake user detect karo signup pe
exports.analyzeUser = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: "Email aur password required hai" });

    const domain = email.split("@")[1]?.toLowerCase();
    const ip = req.ip || req.headers["x-forwarded-for"] || "unknown";

    // 1. Brute force check
    if (!loginAttempts[ip]) loginAttempts[ip] = { count: 0, firstAttempt: Date.now() };
    loginAttempts[ip].count++;
    const timeDiff = (Date.now() - loginAttempts[ip].firstAttempt) / 1000 / 60;
    if (timeDiff < 1 && loginAttempts[ip].count > 5) return res.status(429).json({ error: "🚨 Too many attempts. Please wait 1 minute." });
    if (timeDiff >= 1) loginAttempts[ip] = { count: 1, firstAttempt: Date.now() };

    // 2. Blocked domain check
    if (BLOCKED_DOMAINS.has(domain)) return res.status(400).json({ error: "🚨 Temporary/disposable email allowed nahi hai. Real email use karo." });

    // 3. Fake pattern check
    if (isFakeEmailPattern(email.split("@")[0].toLowerCase())) return res.status(400).json({ error: "🚨 Fake email pattern detected. Real email use karo." });

    // 4. Weak password check
    if (WEAK_PASSWORDS.has(password.toLowerCase())) return res.status(400).json({ error: "🚨 Password bahut weak hai. Strong password use karo." });

    // 5. AI check with fallback
    try {
      const prompt = `Security analyst: is this signup fake or bot?
Email: ${email}, Domain: ${domain}, Password length: ${password?.length || 0}
Check: random username, suspicious domain, very short password.
Respond ONLY: {"isFake": true/false, "reason": "short or null"}`;
      const text = await generateWithFallback(prompt);
      if (text) {
        try {
          const result = JSON.parse(text);
          if (result.isFake) return res.status(400).json({ error: `🚨 Suspicious account: ${result.reason}` });
        } catch {}
      }
    } catch (aiErr) {
      console.warn("AI check skipped:", aiErr.message?.slice(0, 60));
    }

    next();
  } catch (err) {
    console.error("User analysis error:", err.message);
    next();
  }
};
