import React, { useEffect, useState } from "react";

import { useContact } from "../datastore/contexts/ContactContext";
import { addContactToDB } from "../datastore/actions/ContactActions";
import { applicationProperties } from "../ApplicationConstants";
import { Alert, Button, Card, Contact, Input, Label, Logo, Textarea } from "@zjournal/ui-library";

export default function ContactUs() {
  const { dispatch, state: contactState } = useContact();
  // Only show the thank-you for a message sent from this visit to the page: the contact status
  // lives in app-wide context, so it would otherwise still say "success" on the next visit.
  const [submitted, setSubmitted] = useState(false);

  const sending = submitted && contactState.status === "add_contact_loading";
  const sent = submitted && contactState.status === "add_contact_success";
  const failed = submitted && contactState.status === "add_contact_error";

  useEffect(() => {
    window.document.title = `Contact Us - ${applicationProperties.title}`;
  }, []);

  const contactUsSubmitted = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (sending) return;

    const form = new FormData(e.currentTarget);
    const field = (name: string) => String(form.get(name) ?? "").trim();
    const phone = field("contact_phone");

    const contactOut: Contact = {
      name: field("contact_name"),
      email: field("contact_email"),
      ...(phone && { phone }),
      comment: field("contact_comment"),
      createdAt: new Date(),
    };

    setSubmitted(true);
    addContactToDB(dispatch, contactOut);
  };

  return (
    <div className="contact-us m-auto min-h-[93vh] w-full max-w-[450px] min-w-[200px] px-8 pt-[100px] pb-8">
      {sent ? (
        <Card className="p-4">
          <h2>Thank you !</h2>
          <div className="p-4">
            Thanks for contacting
            <br />
            <br /> <Logo subtext={`by ${applicationProperties.author}`} /> <br />
            We will get back to you soon.
          </div>
          <div>
            <Button variant="link" className="px-0" onClick={() => setSubmitted(false)}>
              Send another message
            </Button>
          </div>
        </Card>
      ) : (
        <form id="contactUsForm" onSubmit={contactUsSubmitted}>
          <h4>Contact</h4>
              <div className="mb-4">
                <Label htmlFor="contactNameInput">
                  Full Name
                </Label>
                <Input
                  type="text"
                  id="contactNameInput"
                  name="contact_name"
                  autoComplete="name"
                  required
                />
              </div>
              <div className="mb-4">
                <Label htmlFor="contactEmailInput">
                  Email address
                </Label>
                <Input
                  type="email"
                  id="contactEmailInput"
                  name="contact_email"
                  placeholder="name@example.com"
                  autoComplete="email"
                  required
                />
              </div>
              <div className="mb-4">
                <Label htmlFor="contactPhoneInput">
                  Phone Number <span className="text-sm text-muted">(optional)</span>
                </Label>
                <Input
                  type="tel"
                  id="contactPhoneInput"
                  name="contact_phone"
                  placeholder="Enter phone number"
                  autoComplete="tel"
                  minLength={7}
                />
              </div>
              <div className="mb-4">
                <Label htmlFor="commentsTextArea">
                  Comments
                </Label>
                <Textarea
                  id="commentsTextArea"
                  name="contact_comment"
                  rows={3}
                  required
                />
              </div>
              {failed && (
                <Alert variant="danger" role="alert">
                  Your message couldn't be sent. Please try again.
                </Alert>
              )}
              <div className="mb-4">
                <Button type="submit" disabled={sending}>
                  {sending ? "Sending…" : "Submit"}
                </Button>
              </div>
        </form>
      )}
    </div>
  );
}
