import { useEffect } from "react";
import { getContactsDB } from "../../datastore/actions/ContactActions";
import { useContact } from "../../datastore/contexts/ContactContext";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
  getDate,
  PageTitle,
} from "@zjournal/ui-library";

export const Contacts = () => {
  const { dispatch, state: contactState } = useContact();

  useEffect(() => {
    getContactsDB(dispatch);
  }, []);

  const contacts = contactState.status === "get_contacts_success" ? contactState.contacts : [];

  return (
    <div className="contacts container">
      <PageTitle title="Contacts" />{" "}
      {contacts.length > 0 && (
        // Any number of contacts can be open at once.
        <Accordion type="multiple" flush id="accordionPanelsStayOpenContacts">
          {contacts.map((contact, index) => (
            <AccordionItem value={`contact-${index}`} key={contact.id ?? index}>
              <AccordionTrigger headingAs="h2">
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
              </AccordionTrigger>
              <AccordionContent>
                <strong>{contact.email}</strong>
                <div className="block md:hidden">
                  <strong>{contact.phone}</strong>
                </div>
                <br />
                {/* Typed by public visitors into a plain textarea: render as text, never HTML. */}
                <div className="break-words" style={{ whiteSpace: "pre-wrap" }}>
                  {contact.comment}
                </div>
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      )}
      <h1>{contactState.contacts.length} Total</h1>
    </div>
  );
};
