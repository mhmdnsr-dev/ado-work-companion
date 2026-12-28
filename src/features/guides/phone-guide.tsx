import { GuideSection, GuideTerms, Out, To } from '@/features/guides/guide-parts';
import { Screenshot } from '@/features/home/screenshot';

const MOBILE =
  'https://learn.microsoft.com/en-us/azure/devops/project/navigation/mobile-work';

export function PhoneGuide() {
  return (
    <>
      <p>
        There are two ways: Microsoft’s mobile pages, which open in your browser, and ADO
        Work Companion, a free app for daily task updates. They work on the same data, so
        you can use both.
      </p>

      <GuideSection title="Microsoft’s mobile pages">
        <p>
          Open a link to a work item on your phone, for example from an Azure DevOps
          email. It opens as a page made for small screens, with nothing to install.
        </p>
        <GuideTerms
          terms={[
            {
              name: 'What you can do',
              text: 'Change the state and other fields, comment, add attachments and tags, and read the history. Lists show what is assigned to you and what you follow, in all projects.',
            },
            {
              name: 'What you can’t do there',
              text: 'Create a work item, or add a link to one.',
            },
          ]}
        />
        <p>
          <Out href={MOBILE}>Microsoft’s guide to the mobile pages</Out>
        </p>
      </GuideSection>

      <GuideSection title="ADO Work Companion">
        <p>
          Made for the things you do every day: see your open tasks, log hours, move a
          task, answer a comment, and check the sprint. You can also create tasks, and
          choose to keep your work on the phone for when there is no connection.
        </p>
        <Screenshot
          name="my-work"
          alt="My Work: a coloured folder for each User Story, with the current task and its hours first"
          className="h-96 border-b border-b-border"
        />
        <p>
          It doesn’t show code, pull requests or pipelines. For those, open the Azure
          DevOps website.
        </p>
      </GuideSection>

      <GuideSection title="Put it on your home screen">
        <GuideTerms
          terms={[
            {
              name: 'Android',
              text: 'Open Settings here and tap Install, or use Install in your browser’s menu.',
            },
            {
              name: 'iPhone',
              text: 'Open this site in Safari, tap Share, then Add to Home Screen.',
            },
          ]}
        />
      </GuideSection>

      <GuideSection title="Connect it">
        <p>
          <To href="/help/azure-devops-token">Create a token</To>, then{' '}
          <To href="/settings">connect the app</To> with it and the name of your
          organization. Check first that your company allows personal access tokens in
          other apps.
        </p>
      </GuideSection>
    </>
  );
}
