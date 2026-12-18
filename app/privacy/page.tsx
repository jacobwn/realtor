export const metadata = { title: "Privacy Policy" };

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-10 leading-relaxed">
      <h1 className="mb-2 text-3xl font-bold">Privacy Policy</h1>
      <p className="mb-6 text-sm text-gray-500">Last updated: December 17, 2026</p>

      <p className="mb-4">
        This policy explains how [YOUR APP NAME] (&quot;we&quot;, &quot;us&quot;) handles your
        information when you use our website at https://jacobvn.com.
      </p>

      <h2 className="mb-2 mt-8 text-xl font-semibold">Information we collect</h2>
      <p className="mb-4">
        When you sign in with Google, we receive your name, email address, and profile
        picture from your Google account. We do not receive your Google password. We do
        not access any other Google data (such as Gmail, Drive, or Calendar).
      </p>
      <p className="mb-4">
        We also store information you provide while using the app, such as [saved
        listings, preferences, etc.: edit to match your app].
      </p>

      <h2 className="mb-2 mt-8 text-xl font-semibold">How we use your information</h2>
      <ul className="mb-4 list-disc pl-6">
        <li>To create and identify your account</li>
        <li>To provide and improve the app&apos;s features</li>
        <li>To contact you about your account if necessary</li>
      </ul>

      <h2 className="mb-2 mt-8 text-xl font-semibold">Cookies</h2>
      <p className="mb-4">
        We use essential cookies to keep you signed in (session cookies). We do not use
        them for advertising.
      </p>

      <h2 className="mb-2 mt-8 text-xl font-semibold">Sharing your information</h2>
      <p className="mb-4">
        We do not sell your personal information. We only share it with service
        providers needed to run the app (for example, hosting and database providers),
        or if required by law.
      </p>

      <h2 className="mb-2 mt-8 text-xl font-semibold">Data retention and deletion</h2>
      <p className="mb-4">
        We keep your information while your account is active. To delete your account
        and data, email us at the address below and we will remove it.
      </p>

      <h2 className="mb-2 mt-8 text-xl font-semibold">Children</h2>
      <p className="mb-4">
        The app is not intended for children under 13, and we do not knowingly collect
        their information.
      </p>

      <h2 className="mb-2 mt-8 text-xl font-semibold">Changes</h2>
      <p className="mb-4">
        We may update this policy and will change the date above when we do.
      </p>

      <h2 className="mb-2 mt-8 text-xl font-semibold">Contact</h2>
      <p>Questions or deletion requests: [your-email@example.com]</p>
    </main>
  );
}