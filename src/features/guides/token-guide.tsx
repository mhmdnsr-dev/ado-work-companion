import {
  GuideNote,
  GuideSection,
  GuideSteps,
  GuideTerms,
  Out,
  To,
} from '@/features/guides/guide-parts';

const MICROSOFT =
  'https://learn.microsoft.com/en-us/azure/devops/organizations/accounts/use-personal-access-tokens-to-authenticate';
const GLOBAL_TOKENS =
  'https://devblogs.microsoft.com/devops/retirement-of-global-personal-access-tokens-in-azure-devops/';

export function TokenGuide() {
  return (
    <>
      <p>
        A personal access token, or PAT, lets an app work in Azure DevOps as you, without
        your password. You choose what it may do and when it ends, and you can cancel it
        at any time.
      </p>

      <GuideSection title="Create the token">
        <GuideSteps
          steps={[
            {
              title: 'Open your organization',
              text: 'Go to dev.azure.com/ followed by the name of your organization, and sign in.',
            },
            {
              title: 'Open Personal access tokens',
              text: 'It is in User settings, the icon beside your picture at the top right.',
            },
            {
              title: 'Select New Token',
              text: 'Give it a name you will recognize later, such as “Phone”.',
            },
            {
              title: 'Choose one organization',
              text: 'Pick the one you work in, not “All accessible organizations”.',
            },
            {
              title: 'Choose when it ends',
              text: 'A shorter time is safer. Azure DevOps sends you an email before the end.',
            },
            {
              title: 'Tick only the permissions you need',
              text: 'Azure DevOps calls them scopes. If one is missing from the list, select “Show all scopes”.',
            },
            {
              title: 'Select Create, then copy the token',
              text: 'Copy it before you close the window. It is never shown again.',
            },
          ]}
        />
        <GuideNote title="Tokens for all organizations stop on January 27, 2027">
          If you made one for “All accessible organizations”, create a new one for a
          single organization before then.{' '}
          <Out href={GLOBAL_TOKENS}>Microsoft’s notice</Out>
        </GuideNote>
      </GuideSection>

      <GuideSection title="Permissions this app needs">
        <GuideTerms
          terms={[
            {
              name: 'Work Items: Read & write',
              text: 'Your tasks, their hours, comments, attachments and queries.',
            },
            {
              name: 'Project and Team: Read',
              text: 'The list of projects, teams and people.',
            },
            { name: 'Analytics: Read', text: 'Optional. The sprint burndown.' },
            {
              name: 'Notifications: Read & write',
              text: 'Optional. Following a work item.',
            },
          ]}
        />
        <p>
          Then <To href="/settings">connect the app</To>: enter the name of your
          organization, paste the token, and choose your project.
        </p>
      </GuideSection>

      <GuideSection title="When it doesn’t work">
        <GuideTerms
          terms={[
            {
              name: 'You can’t create a token',
              text: 'Your company can block tokens, or limit their permissions and how long they last. Ask the administrator of your Azure DevOps organization.',
            },
            {
              name: 'The token is refused',
              text: 'Check that you copied all of it, that it hasn’t ended, and that it belongs to the organization you typed.',
            },
            {
              name: 'It was never used, and now it is refused',
              text: 'With a Microsoft work account, sign in with a new token within 90 days, or it becomes inactive.',
            },
            {
              name: 'Something is missing or can’t be saved',
              text: 'A token never allows more than you may do yourself. If you can do it on the website, add the permission: open the token and select Edit.',
            },
          ]}
        />
      </GuideSection>

      <GuideSection title="Keep it safe">
        <p>
          Treat it like a password: don’t send it in a chat or an email. If you lose it,
          or stop using it, open the same page, select the token, then Revoke. It stops
          working for every app that uses it.
        </p>
        <p>
          For scripts and pipelines, Microsoft recommends Microsoft Entra tokens instead.
          Its own <Out href={MICROSOFT}>guide to personal access tokens</Out> explains
          both.
        </p>
      </GuideSection>
    </>
  );
}
