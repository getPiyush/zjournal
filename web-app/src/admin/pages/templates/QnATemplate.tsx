import React, { useEffect, useRef, useState } from "react";
import { useQnA } from "../../../datastore/contexts/QnAContext";
import {
  addQnAToDB,
  deleteQnAFromDB,
  getQnAsDB,
} from "../../../datastore/actions/QnAActions";
import { Collapsible } from "radix-ui";
import { parsex, QnA, Button, Card, CardBody, ConfirmationButton, controlClasses } from "@zjournal/ui-library";

export const QnATemplate = () => {
  const { dispatch, state: qnaState } = useQnA();

  const { qnas } = qnaState;

  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const adding = useRef(false);

  useEffect(() => {
    getQnAsDB(dispatch);
  }, []);

  // Clear the form only once the question is actually added, so a failed add keeps the text.
  useEffect(() => {
    if (!adding.current) return;
    if (qnaState.status === "add_qna_success") {
      adding.current = false;
      setQuestion("");
      setAnswer("");
    } else if (qnaState.status === "add_qna_error") {
      adding.current = false;
    }
  }, [qnaState.status]);

  const qnASubmitted = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    e.stopPropagation();

    const qnAOut: QnA = {
      question,
      answer,
      published: true,
      createdAt: new Date(),
    };
    adding.current = true;
    addQnAToDB(dispatch, qnAOut);
  };

  const resetForm = () => {
    setQuestion("");
    setAnswer("");
  };

  const qnADeleted = (id: string) => {
    deleteQnAFromDB(dispatch, id);
  };

  return (
    <div className="admin-template-about container">
      <form id="qnAForm" onSubmit={qnASubmitted} onReset={resetForm}>
        <div>
          <div>
            <h4>Q &amp; A Template</h4> <hr />
          </div>
        </div>
        <div>
          <div>
            <label htmlFor="qna_input_question" className="mb-2 text-xl font-bold">
              Question
            </label>
          </div>
        </div>
        <div>
          <div>
            <input
              id="qna_input_question"
              className={controlClasses()}
              type="text"
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              required
            />
          </div>
        </div>
        <div>
          <div>
            <label htmlFor="qna_input_answer" className="mb-2 text-xl font-bold">
              Answer
            </label>
          </div>
        </div>
        <div>
          <div>
            <textarea
              id="qna_input_answer"
              rows={6}
              className={controlClasses()}
              value={answer}
              onChange={(event) => setAnswer(event.target.value)}
              required
            ></textarea>
          </div>
        </div>

        <div>
          <div className="flex justify-between p-4">
            <Button type="submit" disabled={qnaState.status === "add_qna_loading"}>
              Add
            </Button>
            <Button variant="danger" type="reset">
              Reset
            </Button>
          </div>
        </div>
      </form>
      <hr />

      {qnas.map((qna, index) => {
        // Stable across renders (a random part here re-mounted every row on each render,
        // collapsing any open answer).
        const key = qna.id ?? `unsaved-${index}`;
        return (
          <div key={key}>
            <div>
              {/* The question opens and closes its answer. */}
              <Collapsible.Root>
                <Collapsible.Trigger className="admin-preview flex w-full border-0 bg-transparent px-3 py-1.5 text-left">
                  <h5>
                    {qnas.length - index} . {qna.question}
                  </h5>
                </Collapsible.Trigger>
                <Collapsible.Content>
                  <Card className="admin-preview">
                    <CardBody>{parsex(qna.answer)} </CardBody>
                  </Card>
                </Collapsible.Content>
              </Collapsible.Root>
              <div>
                <ConfirmationButton
                  confirmationMessage="Are you sure you want to delete this question?"
                  iconComp={null}
                  disabled={!qna.id}
                  buttonText="Delete"
                  confirmationClick={() => qnADeleted(qna.id!)}
                />
                <hr />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};
