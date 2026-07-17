export default function PrivacyPage() {
  return (
    <main className="min-h-screen p-8">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-2xl font-bold text-green-700 mb-6">Privacy Policy</h1>

        <p className="text-gray-700 mb-4">
          OLGE Green Pages is a directory of sustainability-focused organizations.
          This page explains what information we collect when you submit a listing,
          and how it is used.
        </p>

        <h2 className="text-xl font-bold mt-6 mb-2">What we collect</h2>
        <p className="text-gray-700 mb-4">
          When you submit an organization through our form, we collect the information
          you provide: organization name, email, country, city, website, description,
          organization type, offering type, category, SDGs, LinkedIn, contact person,
          logo URL, and social media links. Required fields are name, email, country,
          category, organization type, offering type, and description — everything
          else is optional.
        </p>

        <h2 className="text-xl font-bold mt-6 mb-2">How we use it</h2>
        <p className="text-gray-700 mb-4">
          This information is used only to display your organization on our public
          map and directory, and to let visitors learn about and contact you. Before
          a listing appears publicly, it is reviewed by our team.
        </p>

        <h2 className="text-xl font-bold mt-6 mb-2">Who sees it</h2>
        <p className="text-gray-700 mb-4">
          While a submission is pending review, only our administrators can see it.
          Once approved, the listing (including the information you chose to provide)
          becomes visible to anyone visiting the site.
        </p>

        <h2 className="text-xl font-bold mt-6 mb-2">Your choices</h2>
        <p className="text-gray-700 mb-4">
          You can ask us to update or remove your listing at any time by emailing us
          at <a href="mailto:openlibraryeconomy@proton.me" className="text-green-700 underline">openlibraryeconomy@proton.me</a>.
        </p>

        <h2 className="text-xl font-bold mt-6 mb-2">Contact</h2>
        <p className="text-gray-700">
          Questions about this policy? Reach out to us at{' '}
          <a href="mailto:openlibraryeconomy@proton.me" className="text-green-700 underline">openlibraryeconomy@proton.me</a>.
        </p>
      </div>
    </main>
  );
}