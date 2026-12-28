import {
  GuideNote,
  GuideSection,
  GuideSteps,
  GuideTerms,
  Out,
  To,
} from '@/features/guides/guide-parts';
import { Screenshot } from '@/features/home/screenshot';

const TASKS = 'https://learn.microsoft.com/en-us/azure/devops/boards/sprints/add-tasks';
const TASKBOARD =
  'https://learn.microsoft.com/en-us/azure/devops/boards/sprints/task-board';

export function HoursGuide() {
  return (
    <>
      <p>
        Azure Boards has no timesheet. You log your time on the task itself, by changing
        two numbers: how much you have done, and how much is left.
      </p>

      <GuideSection title="The three numbers on a task">
        <GuideTerms
          terms={[
            {
              name: 'Original Estimate',
              text: 'What you expected at the start. It normally stays as it is.',
            },
            {
              name: 'Completed Work',
              text: 'All the time spent so far, not only today’s.',
            },
            {
              name: 'Remaining Work',
              text: 'What is still left. The sprint burndown and capacity use this one.',
            },
          ]}
        />
        <p>
          Projects that use the Scrum process normally have only Remaining Work. Agile and
          CMMI projects have all three.
        </p>
      </GuideSection>

      <GuideSection title="Log hours on the website">
        <GuideSteps
          steps={[
            { title: 'Open the task', text: 'From the board, the sprint, or a search.' },
            {
              title: 'Add your hours to Completed Work',
              text: 'If it says 2 and you worked 3 hours, type 5.',
            },
            {
              title: 'Lower Remaining Work',
              text: 'If it says 6, type 3. Type more if the task turned out bigger.',
            },
            { title: 'Save the task' },
          ]}
        />
        <GuideNote title="When a task grows">
          Remaining Work may go up. You planned 8 hours, worked 4, and find that it needs
          16 more than you thought: 8 − 4 + 16, so 20 are left.
        </GuideNote>
      </GuideSection>

      <GuideSection title="Common mistakes">
        <GuideTerms
          terms={[
            {
              name: 'Typing only today’s hours',
              text: 'Completed Work is a total, so today’s number would replace all the days before.',
            },
            {
              name: 'Forgetting Remaining Work',
              text: 'Without it, the burndown stays flat while the team works. Update it before the daily meeting.',
            },
            {
              name: 'Closing a task that isn’t finished',
              text: 'Moving it to Done on the taskboard sets Remaining Work to 0, except in CMMI projects. If you open it again, type what is left.',
            },
          ]}
        />
      </GuideSection>

      <GuideSection title="Log hours from your phone">
        <p>
          ADO Work Companion does the sums. Type the hours you worked, and it adds them to
          Completed Work and takes them from Remaining Work. Today shows how much of your
          day is logged, and adds hours to several tasks at once.
        </p>
        <Screenshot
          name="timesheet"
          alt="Today: 4.5 of 8 hours logged, with buttons to add hours to several tasks"
          className="h-96 border-b border-b-border"
        />
        <p>
          It is free. You need <To href="/help/azure-devops-token">a token</To> to connect
          it.
        </p>
      </GuideSection>

      <p className="text-meta text-muted-foreground">
        From Microsoft: <Out href={TASKS}>tasks and estimates</Out>,{' '}
        <Out href={TASKBOARD}>the taskboard</Out>.
      </p>
    </>
  );
}
