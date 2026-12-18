import React, { useEffect, useState } from "react";
import { Check, Textarea } from "../../ui/elements";

import { ComponentObject } from "../../Types";
import { Table } from "../Table";

type ListProps = {
  tableData: ComponentObject;
  updateTableData: (data: ComponentObject) => void;
};

export const TableEditor = ({ tableData, updateTableData }: ListProps) => {
  const [tData, setTData] = useState(tableData.data);
  const [numbered, setNumbered] = useState(tableData.numbered);

  useEffect(() => {
    updateComponent();
  }, [tData, numbered]);

  const updateComponent = () => {
    const updatedComponent = { ...tableData, data: tData, numbered: numbered };
    updateTableData(updatedComponent);
  };

  const checkSelected = () => {
    setNumbered(!numbered);
  };

  const textChanged = (event: React.ChangeEvent<HTMLTextAreaElement>) => {
    const itemValue = event.target.value;
    if (itemValue.split(/\r/g).length > 0) {
      setTData(itemValue);
    }
  };

  const tdata = `|hefwiofhweyof|klfjlkfjsdlkjsdkl|
|kdsfhksdjfhsdjk|kdlsfjskldjskl|
|kjdfhsjkdhskjd|kldsjclkdsfjslk|`;

  return (
    <React.Fragment>
      <Check id="flexCheckDefault" label="Header (first row)?" checked={numbered} onChange={checkSelected} />
      <hr />
      <div className="px-2">
        <Textarea id="dataInputTextAres" rows={10} onChange={textChanged} defaultValue={tData} />
      </div>
      <hr />
      <div style={{ zoom: ".7" }}>
        <Table tableData={{ ...tableData, data: tData, numbered: numbered }} />
      </div>
    </React.Fragment>
  );
};
