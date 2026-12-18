import React, { useEffect, useState } from "react";
import { CirclePlus, Trash2 } from "lucide-react";

import { Button } from "../../ui/button";
import { Check, Input } from "../../ui/elements";

import { ComponentObject } from "../../Types";

type ListProps = {
  listData: ComponentObject;
  updateListData: (data: ComponentObject) => void;
};

export const ListEditor = ({ listData, updateListData }: ListProps) => {
  let listProp = [];
  if (typeof listData.data !== "string") {
    listProp = listData.data;
  } else {
    listProp = [listData.data];           
  }

  const [list, setList] = useState(listProp);
  const [numbered, setNumbered] = useState(listData.numbered);

  useEffect(() => {
    updateComponent();
  }, [list, numbered]);

  const updateComponent = () => {
    const updatedComponent = { ...listData, data: list, numbered: numbered };
    updateListData(updatedComponent);
  };

  const checkSelected = () => {
    setNumbered(!numbered);
  };

  const textChanged = (event: React.ChangeEvent<HTMLInputElement>) => {
    const itemValue = event.target.value;
    const itemIndex = Number(event.target.id.split("_")[0]);

    if (itemValue.split(/\r/g).length > 0) {
      let newList = [...list];
      newList[itemIndex] = itemValue;
      setList(newList);
    }
  };

  const onDeleteClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    const itemIndex = Number(event.currentTarget.id.split("_")[0]);
    let newList = [...list];
    newList.splice(itemIndex, 1);
    setList(newList);
  };

  const onAddClick = () => {
    let newList = [...list];
    newList.push("");
    setList(newList);
  };

  const getEditItem = (index, text) => {
    return (
      <div className="m-1 flex items-center gap-1">
        <Input
          className="text-base"
          id={index + "_exampleFormControlInput1"}
          value={text}
          onChange={textChanged}
        />
        {index !== list.length - 1 && (
          <Button id={index + "_deleteButton"} onClick={onDeleteClick} variant="danger" size="sm" aria-label="Remove item">
            <Trash2 aria-hidden="true" className="size-4" />
          </Button>
        )}
        {index === list.length - 1 && (
          <Button id={"addButton"} onClick={onAddClick} size="sm" aria-label="Add item">
            <CirclePlus aria-hidden="true" className="size-4" />
          </Button>
        )}
      </div>
    );
  };

  return (
    <div
      className="list-editor container"
      id={listData.componenType + "_" + listData.componentId}
      key={"key_" + listData.componentId}
    >
      <Check id="flexCheckDefault" label="Numbered Checkbox?" checked={numbered} onChange={checkSelected} />
      <div>
        {numbered && (
          <ol type="1">
            {/**  */}
            {list.map((item, index) => (
              <li>
                {getEditItem(index, item)}
              </li>
            ))}
          </ol>
        )}
        {!numbered && (
          <ul>
            {/**  key={`key_${index}_${item.replace(/[^A-Z0-9]/gi, "_")}`} */}
            {list.map((item, index) => (
              <li>
                {getEditItem(index, item)}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};
