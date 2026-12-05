import type { Metadata } from "next";

import { H2, LegalPage, List } from "@/components/legal-page";
import { CONTACT_EMAIL } from "@/lib/legal";

export const metadata: Metadata = { title: "Privacy · Sukat" };

export default function PrivacyPage() {
  return (
    <LegalPage
      page="privacy"
      title="Privacy Policy"
      summary={
        <p>
          We keep what your store needs to run Sukat: accounts, stock records, scanned photos and
          attendance. We don&apos;t sell it or show ads. You can download it, fix it, or ask us to
          delete it.
        </p>
      }
    >
      <p>
        Sukat is an inventory app for hardware stores. This page says what we store, why, who
        else handles it, how long we keep it, and how to reach us. We follow the Philippine Data
        Privacy Act of 2012 (Republic Act 10173).
      </p>

      <H2>What we store</H2>
      <List>
        <li>
          <b>Your account:</b> your name, your email or username, and your password. The password
          is stored only as a secure hash: no one can read it, including us. We also note when you
          agreed to these terms, and which version.
        </li>
        <li>
          <b>Your store:</b> its name and address (if you add one), and your staff: their names,
          emails or usernames, and roles. An invite stores the name, email (if given) and role it
          was made for.
        </li>
        <li>
          <b>Store records:</b> products, prices, stock, sales, deliveries, adjustments, voids, and
          who made each one and when.
        </li>
        <li>
          <b>Attendance:</b> for each staff member, whether they were present, late, on a half day, or absent on a
          day, as marked in Attendance.
        </li>
        <li>
          <b>Photos:</b> pictures of handwritten lists or receipts you scan, and what the AI read
          from them.
        </li>
        <li>
          <b>AI use:</b> for each AI request, the date, the feature, the number of tokens, and the
          cost. We do not save your chat questions or answers on our servers.
        </li>
        <li>
          <b>Emails we send:</b> invites, password resets and email confirmations. The address and
          message are kept only until the email is sent.
        </li>
        <li>
          <b>Security records:</b> failed sign-ins and sign-ups (email or username, and IP
          address), to stop password guessing.
        </li>
        <li>
          <b>Technical logs:</b> the page or API path, status, and time of each request, with a
          request number. No passwords, tokens, or search text.
        </li>
      </List>
      <p>
        We do not sell your data, show ads, or use it for anything except running Sukat for your
        store.
      </p>

      <H2>On your phone</H2>
      <List>
        <li>
          <b>Sign-in cookie:</b> keeps you signed in on this phone until you sign out, for up to
          400 days.
        </li>
        <li>
          <b>Google sign-in cookies</b> (only if you use Continue with Google): last up to 15
          minutes, just to finish signing in.
        </li>
        <li>
          <b>Ask Sukat chat:</b> kept in the open browser tab only, and cleared when you sign out.
        </li>
        <li>
          <b>Light or dark look:</b> your choice is saved in this browser.
        </li>
      </List>

      <H2>Who else handles your data</H2>
      <p>These companies process data for us, only to run Sukat:</p>
      <List>
        <li>
          <b>Anthropic (Claude)</b> and <b>Google (Gemini)</b>: AI models that read scanned photos
          and answer chat questions. They receive the photo or question, and the store data needed
          to answer it. We use their paid API plans, under which they do not use your data to train
          their models.
        </li>
        <li>
          <b>Google sign-in</b> (if you choose Continue with Google): Google tells us your name, your
          email and an account id, so you can sign in without a Sukat password. We never get your
          Google password.
        </li>
        <li>
          <b>Our email provider</b>: sends invites, password resets and email confirmations.
        </li>
        <li>
          <b>Cloudflare R2</b>: stores scanned photos.
        </li>
        <li>
          <b>Our hosting and database provider</b>: runs the app and stores the data above.
        </li>
        <li>
          <b>Sentry</b> (if turned on): receives error reports, with the error, the page, and the
          request number. We switch off names, emails, cookies, and other personal data in these
          reports.
        </li>
      </List>
      <p>Some of these companies may store data outside the Philippines.</p>

      <H2>How long we keep it</H2>
      <List>
        <li>Account, store records, attendance, and photos: while your store uses Sukat.</li>
        <li>
          Deleted photos: 30 days in the Bin, where a manager or secretary can restore them. Then
          they are deleted for good, with what the AI read from them.
        </li>
        <li>
          Links we send stop working on their own: password resets after 30 minutes, email
          confirmations after 48 hours, staff invites after 3 days, and manager invites after 24
          hours.
        </li>
        <li>
          When a store asks us to close its account: we delete its data within 30 days, except what
          the law requires us to keep.
        </li>
        <li>Failed sign-in and sign-up records: 15 minutes.</li>
        <li>Technical logs and error reports: up to 90 days.</li>
      </List>

      <H2>Your rights</H2>
      <p>Under the Data Privacy Act you can:</p>
      <List>
        <li>ask what data we have about you, and get a copy;</li>
        <li>correct wrong data;</li>
        <li>ask us to delete your data or close your account;</li>
        <li>object to how we use your data;</li>
        <li>
          complain to the National Privacy Commission (
          <a href="https://privacy.gov.ph" className="underline">
            privacy.gov.ph
          </a>
          ).
        </li>
      </List>
      <p>
        You can change your name and password yourself in More › Settings. Store managers can
        download the store&apos;s products, transactions, and stock movements at any time: More ›
        Download store data.
      </p>

      <H2>Contact</H2>
      <p>
        For privacy questions or requests, email{" "}
        <a href={`mailto:${CONTACT_EMAIL}`} className="font-bold text-accent-text underline">
          {CONTACT_EMAIL}
        </a>
        . We answer within 15 working days.
      </p>

      <H2>Changes</H2>
      <p>
        If we change this policy, we will update the date at the top. For big changes, we will tell
        store managers in the app or by email.
      </p>
    </LegalPage>
  );
}
