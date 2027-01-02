import LegalPage, { Write } from "./LegalPage";

/** Every sentence here must stay true for the code. SECURITY.md of the server has the same facts. */
export default function TermsPage() {
  return (
    <LegalPage title="Terms and Conditions" other={{ to: "/privacy", name: "Privacy Policy" }}>
<p>These are the rules for using Lumi. They are between you and CyberLeeway. When you sign up, you agree to them. If you do not agree, please do not use Lumi.</p>

<h2>Who can use Lumi</h2><p>Everybody who wants to learn English. If you are younger than 16, a parent or guardian must agree first. A parent must also agree before a learner under 18 pays for a plan.</p>

<h2>Your account</h2><ul><li>You must give your real birth date. It chooses the safety rules, and if you see ads. You can correct it one time. After that, write to us.</li><li>If you give a wrong age on purpose, we can close your account.</li><li>One account is for one person. You can be logged in on one device at a time.</li></ul>
<div className="lg-warn"><h2>Protect your password</h2><ul><li><b>Never share your password or your login with anybody.</b> Not with friends or classmates, and not in a chat with Lumi.</li><li><b>Never post them in public.</b> Not in a forum, a group, a social media post, a screenshot or a video.</li><li>A parent may know the password of a young child.</li><li>Use a password that you use only for Lumi.</li><li>Log out when you use a computer of somebody else.</li><li>If somebody else knows your password or uses your account, change the password at once and write to <Write />.</li></ul>
<p>Anybody with your password can read your talks and your results. If you share your login, we can close your account.</p></div>

<div className="lg-warn"><h2>Be careful with fake emails and messages</h2>
<p><b>No email, phone message, call or social media message from us ever asks for your password, a login code, or your bank or card details.</b></p>
<ul><li>Lumi sends only these emails by itself: a link to start your account, a link for a new password that you asked for, a note that your password was changed, and news about your learning. A person from Lumi can also answer when you write to us.</li><li>Our emails come only from an address that ends in <b>cyberleeway.com</b>.</li><li>Type your password only on Lumi&apos;s own website: <b>app.lumi.cyberleeway.com</b>. Look at the address before you type.</li><li>Did you get a link for a new password that you did not ask for? Do not click it. Delete the email.</li><li>Does a message ask for your password or money, or does it look strange? It is not from us. Do not answer, do not click, do not open files.</li><li><b>Did this happen to you? Write to <Write /> immediately.</b> Write a new email and tell us in your own words what the message says and which address it came from. Do not forward the message and do not send us its files or links: they can be dangerous.</li></ul>
<p>Did you already give your password to somebody? Change it at once, and write to us.</p></div>

<h2>Lumi is an AI</h2><ul><li>Lumi can make mistakes. She can mishear you, miss a mistake, or correct something that was right.</li><li>Lumi&apos;s levels use the CEFR scale from A1 to C2. They are for practice. They are not an official certificate.</li><li>We do not promise that you reach a level or pass an exam.</li><li>Lumi is not a doctor, a lawyer or a help line. In danger, call the emergency number of your country.</li></ul>

<h2>Free trial</h2><p>A new account gets 7 days with every feature. You pay nothing, and you do not give a card. After that your account moves to the Free plan by itself. Nothing that you made is deleted. Each account gets one trial.</p>

<h2>Plans and payment</h2><ul><li>The Plans page shows the price, the features and the limits of each plan.</li><li>You ask for a paid plan in Lumi. It starts when we confirm it.</li><li>If you want a smaller plan, ask for it on the Plans page. You keep your plan until we answer.</li><li>We tell you at least 30 days before a price goes up.</li><li>Lumi can show ads to learners who are 18 or older and said yes to cookies.</li></ul>

<h2>Refunds</h2><p><b>We do not give money back.</b> Running Lumi costs us money from the first minute you use it. So please try every feature in the free trial first, and then choose a plan. Rights that the law gives you always stay.</p>

<h2>What is not allowed</h2><ul><li>Hurting, threatening or cheating other people</li><li>Sexual, hateful or illegal content, and anything that harms children</li><li>Using Lumi to write lies that harm people, or to spread private facts about somebody</li><li>Acting as if you were another person</li><li>Anything that the Online Safety Act, No. 9 of 2024, of Sri Lanka forbids</li><li>Breaking into Lumi, using robots, or trying to get around the limits</li><li>Selling or copying Lumi&apos;s lessons, or sharing your account</li></ul>
<p>If you break these rules, we can stop or close your account. If we can, we tell you why first.</p>

<h2>Your words and our lessons</h2><p>What you write and say stays yours. You allow us to use it to run Lumi for you, as the Privacy Policy says. Lumi&apos;s lessons, pictures, music and name belong to us or to the people who let us use them.</p>

<h2>When Lumi does not work</h2><p>We try to keep Lumi running, but it can stop for repairs or because of a problem. As far as the law allows, we are not responsible for losses that we could not expect. Nothing here takes away rights that the law gives you.</p>

<h2>Leaving</h2><p>You can delete your account on your profile page at any time.</p>

<h2>Changes and law</h2><p>If we change something important, we tell you in Lumi before it starts. The law of Sri Lanka is used. Questions? Write to <Write />.</p>
    </LegalPage>
  );
}
