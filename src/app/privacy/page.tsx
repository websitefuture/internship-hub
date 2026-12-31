import type { Metadata } from "next";
import Link from "next/link";
import { CONTACT_EMAIL, COVERAGE_COUNTRIES, POLICY_UPDATED, SITE_NAME } from "../legal";

export const metadata: Metadata = {
  title: `Privacy Policy | ${SITE_NAME}`,
  description: `What ${SITE_NAME} collects, where it goes, and how to get it deleted.`,
};

export default function PrivacyPage() {
  return (
    <main className="wrap legal">
      <Link className="legal-back" href="/">
        Back to {SITE_NAME}
      </Link>
      <h1 className="legal-h1">Privacy Policy</h1>
      <p className="legal-meta">Last updated {POLICY_UPDATED}</p>

      <p className="legal-lede">
        {SITE_NAME} is a free tool that helps students find internships and nearby businesses worth contacting. This
        page describes exactly what the site collects, who it is sent to, and how to have it removed. It describes
        what the software actually does, not what a template says it might do.
      </p>

      <h2>The short version</h2>
      <ul>
        <li>If you use the site without an account, your answers stay in your own browser.</li>
        <li>If you sign in with Google, your answers, shortlist and tracker are saved so they are there next time.</li>
        <li>When you request a pitch, AI can read a company’s website and draft an email. It is never given your name, school or contact details.</li>
        <li>We never sell your data, and we do not run advertising trackers.</li>
        <li>
          You can have everything deleted at any time. See <a href="#deletion">Deleting your data</a>.
        </li>
      </ul>

      <h2>What we collect</h2>
      <p>It depends on how you use the site.</p>

      <h3>Without an account</h3>
      <p>
        We ask for nothing: no name, no email. Your questionnaire answers and shortlist are stored only in your own
        browser (in <code>localStorage</code>) and are not sent to our database. The same goes for your tracker and the
        emails you draft, your plan and your monthly search and pitch counts. Clearing your browser data removes them.
      </p>

      <h3>Signed in with Google</h3>
      <p>
        Signing in tells us your Google account name and email address. We store only the email address, to find
        your saved answers again; the name is not stored. We do not receive your Google password, and we do not have
        access to your Gmail, contacts, or files. Your questionnaire answers, your generated shortlist and your tracker
        (the businesses you wrote to, the text of those emails, and how each one answered) are saved to our database,
        keyed to your email address, so they can be restored when you return. We keep your plan and monthly search
        and pitch counts with your account so they work across devices.
      </p>

      <h3>The details in your emails</h3>
      <p>
        The name, grade, school, contact and free times you type into “Your details” are kept only in your browser and
        filled into your drafts there. One exception: if you are signed in, an email you edit or mark as sent is
        saved with your tracker, and its text includes whatever you filled in.
      </p>

      <h3>What the AI sees</h3>
      <p>
        When you ask for an AI pitch, our server opens a few pages of its public website and sends that text to an AI model,
        along with the business’s name and type and the kind of work you asked for. Whether you are in high school or
        not is included so the email suits you. The email it writes is kept so the next student does not have to
        wait for it. Follow-ups are written from the business’s name and the project idea only. In a mock interview,
        the AI sees the answers you type, and we do not save them, so leave out anything private.
      </p>
      <p>
        To share the free AI fairly, we count requests against a scrambled code made from your IP address and browser.
        The code changes every day, and we do not store the address itself.
      </p>

      <h3>Replies you report</h3>
      <p>
        When you tell the tracker that a business said yes, said no or did not reply, we store the business, its type,
        the answer and a scrambled random ID from your browser. There is no name or email with it. Those counts move
        businesses up or down for every student. Tapping the same answer again withdraws the report.
      </p>

      <h3>Location</h3>
      <p>
        The whole point of the site is ranking opportunities by how far away they are, so it needs a location. You
        choose how it gets one:
      </p>
      <ul>
        <li>
          <strong>Search for a city or address.</strong> Our server suggests cities as you type. Selecting a city uses
          its approximate center. You can also search for a specific address.
        </li>
        <li>
          <strong>Use my current location</strong>: your browser asks your permission first, and if you allow it we
          receive precise coordinates. You never have to use this option; searching a city works fine.
        </li>
      </ul>
      <p>
        Your location is used to run the search and to calculate distances and drive times. Whenever it is saved
        (in your browser, or with your answers if you are signed in), it is first rounded to about 100 metres, so a
        saved copy never pinpoints your home.
      </p>

      <h3>Analytics</h3>
      <p>
        We count page views, finished searches, AI pitches created, Pro unlock clicks and drafts opened in Gmail.
        These activity counts exclude your search terms, draft text and recipient. For each view it records the page, the site that linked
        you here, your country, whether you are on a phone or a computer, and which browser or app you used (for
        example Safari or Instagram). To count how many different devices
        visit, your browser keeps a random ID in its storage. It is not linked to your name, email or account, and
        we never store your IP address. It does not use cookies, does not build a profile of you, and does not
        follow you to other websites.
      </p>

      <h3>Instagram comments</h3>
      <p>
        If you comment the keyword on one of our Instagram posts asking for the link, Instagram sends us that comment.
        We reply to it, send you the link by direct message, and store the comment ID and your Instagram username so
        we never message you twice for the same comment. We do not store the comment text or anything else from your
        profile. Email us to have that record deleted.
      </p>

      <h2>Cookies and browser storage</h2>
      <p>We keep this deliberately small:</p>
      <ul>
        <li>
          <strong>A sign-in cookie</strong>, set only if you sign in with Google. It keeps you signed in and is
          strictly necessary for that feature. Signing out clears it.
        </li>
        <li>
          <strong>Browser storage</strong> (<code>localStorage</code>), used to remember your answers, shortlist, drafts, tracker
          and details on your own device so the site does not ask you everything twice.
        </li>
        <li>
          <strong>A random device ID</strong> in the same storage, used only to count visits as described under
          Analytics. Clearing your browser data removes it.
        </li>
      </ul>
      <p>
        We do not use advertising or cross-site tracking cookies, which is why the site does not badger you with a
        cookie consent banner.
      </p>

      <h2>Who else receives data</h2>
      <p>
        Running the search means asking other services questions. Here is every third party involved and what it
        receives:
      </p>
      <ul>
        <li>
          <strong>Google</strong>: handles sign-in, if you choose it. Google sees that you signed in to this site.
        </li>
        <li>
          <strong>Supabase</strong>: the database that stores saved answers and shortlists for signed-in users.
        </li>
        <li>
          <strong>Cloudflare</strong>: runs the AI model and stores the finished pitches and the anonymous reply
          counts. It receives what is listed under “What the AI sees”.
        </li>
        <li>
          <strong>The businesses’ own websites</strong>: our server opens them, so they see a visit from us, not from
          you. If you click through to one, it sees you as any visitor.
        </li>
        <li>
          <strong>Your email service</strong>: when you approve an email, the draft opens there and you send it
          yourself.
        </li>
        <li>
          <strong>Netlify</strong>: hosts the site. Standard server logs, including IP addresses, are processed as part
          of hosting.
        </li>
        <li>
          <strong>Meta (Instagram)</strong>: delivers comments on our posts and carries our replies and direct
          messages, if you comment asking for the link.
        </li>
        <li>
          <strong>Adzuna</strong>: the live jobs search. It receives the city name, country, distance and kind
          of work you are searching for, not your identity. Our server also opens some of its public job pages to check
          who can apply. Results are shared with others searching the same thing that day.
        </li>
        <li>
          <strong>OpenStreetMap (Nominatim and Overpass).</strong> If you choose “Search all places” or “Search this
          address,” we send that search text to Nominatim. We also use Nominatim to find the city for coordinates.
          Your own browser asks Overpass (or, when Overpass is down, Nominatim) directly for businesses in a box
          around your location, so that service also sees your IP address, as any website you visit does.
        </li>
        <li>
          <strong>OSRM</strong>: calculates driving distances. It receives the start and end coordinates of a route.
        </li>
      </ul>
      <p>We do not sell personal data, and we do not share it for advertising.</p>

      <h2>Age, and students under 18</h2>
      <p>
        {SITE_NAME} is built for students, including high schoolers, so this section matters more here than on most
        sites.
      </p>
      <ul>
        <li>
          <strong>The site is not intended for children under 13</strong>, and we do not knowingly collect personal
          information from them. If you believe a child under 13 has given us information, email{" "}
          <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> and we will delete it.
        </li>
        <li>
          <strong>If you are under 18</strong>, please ask a parent or guardian before signing in or sharing your
          location, and before emailing any business you find here.
        </li>
        <li>
          You can use the entire site without an account and without precise location. That path keeps your
          information on your own device.
        </li>
      </ul>

      <h2 id="deletion">Deleting your data</h2>
      <p>You have two routes, depending on how you used the site:</p>
      <ul>
        <li>
          <strong>No account</strong>: your data is only in your browser. Use <strong>Clear my data</strong> at the top of the page, or
          clear your browser data for this site. The button also withdraws any replies you reported.
        </li>
        <li>
          <strong>Signed in</strong>: use the <strong>Delete my saved data</strong> button on the results screen to
          erase your saved answers, shortlist, tracker, plan and monthly counts from our database, and withdraw the replies you reported
          from that browser, immediately. You can also email{" "}
          <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> to request deletion, and we will action it.
        </li>
      </ul>
      <p>
        Depending on where you live you may also have rights to access or correct your data. Email us and we will
        help.
      </p>

      <h2>What we deliberately do not collect</h2>
      <p>
        We do not ask for your home address, date of birth, or any document. Your school name and contact details are
        asked for only to fill in your own drafts, as described above, and the site works if you leave them blank.
      </p>

      <h2>Where results come from</h2>
      <p>
        Job listings come from a live jobs API covering {COVERAGE_COUNTRIES.length} countries, and are not screened by
        us. Companies and small businesses to email come from OpenStreetMap’s open data. Those businesses have not
        advertised a role, have no relationship with us, and have not agreed to be contacted. Treat them as leads to
        research, not as confirmed openings.
      </p>

      <h2>Changes</h2>
      <p>
        If this policy changes in a way that affects you, the date at the top will change. Continuing to use the site
        after that means the updated policy applies.
      </p>

      <h2>Contact</h2>
      <p>
        Questions, deletion requests, or anything else: <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
      </p>

      <p className="legal-foot">
        See also our <Link href="/terms">Terms of Service</Link>.
      </p>
    </main>
  );
}
