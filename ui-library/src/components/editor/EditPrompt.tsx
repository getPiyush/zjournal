import { useId, useState } from "react";
import { Trash2 } from "lucide-react";

import { Button } from "../../ui/button";
import { Card, CardBody, Textarea, alertClasses } from "../../ui/elements";

import { ComponentObject } from "../../Types";
import { ListEditor } from "./ListEditor";
import { TableEditor } from "./TableEditor";

type EditPromptProps = {
  component: ComponentObject;
  onCancel: (event: React.MouseEvent<HTMLButtonElement>) => void;
  onUpdate: (editComponent: ComponentObject) => void;
  onDelete: (editComponent: ComponentObject) => void;
};

export default function EditPrompt({
  component,
  onCancel,
  onUpdate,
  onDelete,
}: EditPromptProps) {
  const [compData, setCompData] = useState(component.data);

  const [outComp, setOutComp] = useState(component);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const deleteConfirmationId = useId();

  const onUpdateClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    const editComponent = { ...outComp, data: compData };
    onUpdate(editComponent);
  };

  const onDeleteClick = () => {
    const editComponent = { ...outComp, data: compData };
    onDelete(editComponent);
  };

  const dataChanged = (event: React.ChangeEvent<HTMLTextAreaElement>) => {
    setCompData(event.target.value);
  };

  const getDefaultComponent = () => {
    return (
      <div className="px-2">
        <Textarea id="dataInputTextAres" rows={10} onChange={dataChanged} defaultValue={compData} />
      </div>
    );
  };

  const childComponentUpdated = (compData: ComponentObject) => {
    setOutComp(compData);
    setCompData(compData.data);
  };

  const getEditComponent = () => {
    if (component.componenType === "List") {
      return (
        <ListEditor listData={outComp} updateListData={childComponentUpdated} />
      );
    } else if (component.componenType === "Table") {
      return (
        <TableEditor
          tableData={outComp}
          updateTableData={childComponentUpdated}
        />
      );
    } else {
      return getDefaultComponent();
    }
  };

  return (
    <div id="editPrompt" className={alertClasses("light", "overflow-y-auto")}>
      <h3>Editing {component.componenType}</h3>
      <hr />
      {getEditComponent()}
      <hr />
      <div className="flex justify-between">
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button
          variant="danger"
          aria-label="Delete"
          aria-expanded={confirmingDelete}
          aria-controls={deleteConfirmationId}
          onClick={() => setConfirmingDelete(!confirmingDelete)}
        >
          <Trash2 aria-hidden="true" className="size-4" />
        </Button>
        <Button onClick={onUpdateClick}>Update</Button>
      </div>
      {confirmingDelete && (
        <Card className="mt-2" id={deleteConfirmationId}>
          <CardBody>
            <div>
              <b>Are you sure want to delete?</b>
            </div>
            <br />
            <Button size="sm" onClick={() => setConfirmingDelete(false)}>
              No
            </Button>
            <hr />
            <Button variant="danger" size="sm" onClick={onDeleteClick}>
              Yes
            </Button>
          </CardBody>
        </Card>
      )}
    </div>
  );
}
