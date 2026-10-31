import React from 'react';

const PrivacyPolicy: React.FC = () => {
  return (
    <div className="min-h-screen bg-gray-50 text-gray-800 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto bg-white p-8 shadow-sm rounded-xl text-left">
        <h1 className="text-3xl font-bold text-gray-900 mb-6">Privacy Policy for AR Eyes</h1>
        <p className="text-sm text-gray-500 mb-8">Effective Date: October 23, 2026</p>

        <section className="mb-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-3">1. Introduction</h2>
          <p className="leading-relaxed">
            Welcome to AR Eyes. This Privacy Policy explains how we collect, use, and protect your information when you authenticate and use our augmented reality and 3D reconstruction platform.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-3">2. Google User Data Collection and Usage</h2>
          <p className="leading-relaxed mb-2">
            AR Eyes requests access to specific Google user data to function properly. We collect and use this data as follows:
          </p>
          <ul className="list-disc pl-6 space-y-2 leading-relaxed">
            <li>
              <strong>Account Authentication (Basic Profile and Email):</strong> We request access to your Google email address and basic profile information. This data is used exclusively to create your AR Eyes account, identify your session, and allow you to save your 3D assets to your specific profile.
            </li>
          </ul>
        </section>

        <section className="mb-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-3">3. Data Storage, Sharing, and Retention</h2>
          <ul className="list-disc pl-6 space-y-2 leading-relaxed">
            <li>
              <strong>Storage and Third-Party Sharing:</strong> Your Google profile data and uploaded media are stored securely on our cloud database. We do not share, sell, or transfer your Google user data to any third-party marketing services or AI model providers. 
            </li>
            <li>
              <strong>Data Retention and Deletion:</strong> We retain your basic profile data for as long as your account is active. You can revoke AR Eyes' access to your Google account at any time via your Google Account Security settings. You may also request complete deletion of your account and associated data by contacting us.
            </li>
          </ul>
        </section>

        <section className="mb-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-3">4. Limited Use Disclosure</h2>
          <p className="leading-relaxed">
            AR Eyes' use and transfer to any other app of information received from Google APIs will adhere to the <a href="https://developers.google.com/terms/api-services-user-data-policy" className="text-blue-600 hover:underline" target="_blank" rel="noreferrer">Google API Services User Data Policy</a>, including the Limited Use requirements.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-3">5. Contact Us</h2>
          <p className="leading-relaxed">
            If you have questions or wish to request the deletion of your account and 3D assets, please contact:
            <br />
            <strong>Ivan Lai Yao En</strong>
            <br />
            Email: ivanlai2005@gmail.com
          </p>
        </section>
      </div>
    </div>
  );
};

export default PrivacyPolicy;