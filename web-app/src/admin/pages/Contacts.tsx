import { useEffect, useState } from "react";
import { getContactsDB } from "../../datastore/actions/ContactActions";
import { useContact } from "../../datastore/contexts/ContactContext";
import { ChevronDown } from "lucide-react";
import { getDate, PageTitle } from "@zjournal/ui-library";
import {
  accordionBodyClasses,
  accordionButtonClasses,
  accordionChevronClasses,
  accordionClasses,
  accordionItemClasses,
} from "../../components/accordionStyles";

export const Contacts = () => {
  const { dispatch, state: contactState } = useContact();

  useEffect(() => {
    getContactsDB(dispatch);
  }, []);

  const contacts = contactState.status === "get_contacts_success" ? contactState.contacts : [];

  // Any number of contacts can be open at once.
  const [openIndexes, setOpenIndexes] = useState<number[]>([]);
  const toggle = (index: number) =>
    setOpenIndexes((open) => (open.includes(index) ? open.filter((i) => i !== index) : [...open, index]));

  return (
    <div className="contacts container">
      <PageTitle title="Contacts" />{" "}
      {contacts.length > 0 && (
        <div className={accordionClasses(true)} id="accordionPanelsStayOpenContacts">
          {contacts.map((contact, index) => {
            const open = openIndexes.includes(index);
            return (
              <div className={accordionItemClasses} key={contact.id ?? index}>
                <div id={`panelsStayOpen-heading${index}`}>
                  <button
                    className={accordionButtonClasses(open)}
                    type="button"
                    aria-expanded={open}
                    aria-controls={`panelsStayOpen-collapse${index}`}
                    onClick={() => toggle(index)}
                  >
                    <div className="mr-4 flex w-full justify-between">
                      <div className="min-w-[200px]">
                        <b>
                          {index + 1}
                          {` . `}
                          {contact.name}
                        </b>
                      </div>
                      <div className="hidden md:block">{contact.phone}</div>
                      <div>{getDate(contact.createdAt)}</div>
                    </div>
                    <ChevronDown aria-hidden="true" className={accordionChevronClasses(open)} />
                  </button>
                </div>
                <div
                  id={`panelsStayOpen-collapse${index}`}
                  className={accordionBodyClasses}
                  role="region"
                  aria-labelledby={`panelsStayOpen-heading${index}`}
                  hidden={!open}
                >
                  <strong>{contact.email}</strong>
                  <div className="block md:hidden">
                    <strong>{contact.phone}</strong>
                  </div>
                  <br />
                  {/* Typed by public visitors into a plain textarea: render as text, never HTML. */}
                  <div className="break-words" style={{ whiteSpace: "pre-wrap" }}>
                    {contact.comment}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
      <h1>{contactState.contacts.length} Total</h1>
    </div>
  );
};
