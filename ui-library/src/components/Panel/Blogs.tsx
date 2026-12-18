import { months, getMonths } from "../../utils/componentUtil";

type BlogsProps = {
  startDate: string;
  basePath?: string;
};

// The archive: a link per month since the journal started, and links elsewhere.
export default function Blogs({ startDate, basePath = "/web" }: BlogsProps) {
  const monthsYear = getMonths(startDate, new Date().toISOString());

  return (
    <>
      <div className="p-6">
        <span className="italic">By month</span>
        <ol className="mb-0 list-none pl-0">
          {monthsYear.map((monthY) => {
            return (
              <li key={`${monthY.year}-${monthY.month}`}>
                <a href={`${basePath}/articles?blogdate=${monthY.year}-${monthY.month<10?'0':''}${monthY.month+1}`}>{`${months[monthY.month]} ${monthY.year}`}</a>
              </li>
            );
          })}
        </ol>
      </div>

      <div className="p-6">
        <span className="italic">Elsewhere</span>
        <ol className="list-none pl-0">
          <li>
            <a href="https://github.com/getPiyush">GitHub</a>
          </li>
          <li>
            <a href="https://twitter.com/getPiyush">Twitter</a>
          </li>
          <li>
            <a href="https://www.facebook.com/getPiyush">Facebook</a>
          </li>
        </ol>
      </div>
    </>
  );
}
