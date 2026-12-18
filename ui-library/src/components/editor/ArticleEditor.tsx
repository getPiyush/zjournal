import React, { useEffect, useState } from "react";
import { Camera, CirclePlus, RotateCw } from "lucide-react";

import { Button } from "../../ui/button";
import { Badge, Check, Input } from "../../ui/elements";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "../../ui/overlays";

import { ArticleT, ComponentObject } from "../../Types";

import {
  populateComponentFromCode,
  getUid,
  getComponentFromId,
  setComponentById,
  deleteComponent,
  moveComponent,
  DropPosition,
} from "../../utils/componentUtil";

import ArticleContainerEditor from "./ArticleContainerEditor";
import ConfirmationButton from "./ConfirmationButton";
import EditPrompt from "./EditPrompt";
import SidePanelContainer from "./SidePanelContainer";

type ArticleEditorProps = {
  articleIn: ArticleT;
  setPreview: (article: ArticleT) => void;
  defaultArticle: ArticleT;
  availableComponents: string[];
  categories: string[];
  savedArticle?: ArticleT | null;
  /** Called with the article as edited so far (title, settings and content) on every change,
   * so the caller can tell whether there are unsaved edits. */
  onChange?: (article: ArticleT) => void;
};

export default function ArticleEditor({
  articleIn,
  setPreview,
  defaultArticle,
  availableComponents,
  categories,
  savedArticle,
  onChange,
}: ArticleEditorProps) {
  const sampleText = "The quick brown fox, jumps over a lazy dog.!?";

  useEffect(() => {
    if (savedArticle && article.id === "") {
      setArticle(savedArticle);
    }
  }, [savedArticle]);

  const [article, setArticle] = useState<ArticleT>(articleIn);
  const [content, setContent] = useState<ComponentObject[]>(articleIn.content);
  const [editMode, setEditMode] = useState(false);
  const [selectedElement, setSelectedElement] = useState("h2");

  useEffect(() => {
    onChange?.({ ...article, content });
  }, [article, content]);
  const [editComponent, setEditcomponent] = useState<ComponentObject | null>(null);

  const onCategorySelect = (category: string) => {
    setArticle({ ...article, categryId: category });
  };

  const onComponentClick = (event: React.MouseEvent<HTMLDivElement>) => {
    const target: any = event.currentTarget;
    const componentId = target.getAttribute("id");

    const newEditComponent = getComponentFromId(componentId, content);

    setEditcomponent(newEditComponent);
    setEditMode(true);
  };

  const onPreviewClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    const finalarticle = { ...article, content: content };
    setArticle(finalarticle);
    setPreview(finalarticle);
  };

  const onResetClick = () => {
    setArticle(defaultArticle);
    setContent([]);
  };

  const onEditCancel = () => {
    setEditMode(false);
  };

  const onEditUpdate = (editComponent: ComponentObject) => {
    setEditcomponent(editComponent);
    setEditMode(false);
    const updatedComponents = setComponentById(
      editComponent.componentId || "",
      content,
      editComponent
    );
    setContent(updatedComponents);
    setArticle({ ...article, content: updatedComponents });
  };

  const onDelete = (editComponent: ComponentObject) => {
    setEditMode(false);
    const updatedComponents = deleteComponent(
      editComponent.componentId || "",
      content
    );
    setContent(updatedComponents);
    setArticle({ ...article, content: updatedComponents });
  };

  const onReorder = (
    draggedId: string,
    targetId: string,
    position: DropPosition
  ) => {
    const updatedComponents = moveComponent(draggedId, targetId, content, position);
    setContent(updatedComponents);
    setArticle({ ...article, content: updatedComponents });
  };

  const onAddElementClick = () => {
    const defaultHeader = "Click to Update Text";
    const defaultContent = "Click to Update Content";
    const defaultImage = "/images/placeholder-image.png";
    let dynamicData = defaultHeader;
    if (selectedElement === "Image") dynamicData = defaultImage;
    if (selectedElement === "Paragraph") dynamicData = defaultContent;

    let component: ComponentObject = {
      componentId: getUid(),
      componenType: selectedElement,
      data: dynamicData,
      numbered: false,
    };
    const updatedContent = [...content, component];
    setContent(updatedContent);
    setArticle({ ...article, content: updatedContent });
  };

  const titleChanged = (event: React.ChangeEvent<HTMLInputElement>) => {
    const titleValue = event.target.value;
    if (titleValue.split(/\r/g).length > 0) {
      setArticle({ ...article, title: titleValue });
    }
  };

  const publishStatusUpdated = () => {
    setArticle({ ...article, published: !article.published });
  };

  const deleteStatusUpdated = () => {
    setArticle({ ...article, deleteFlag: !article.deleteFlag });
  };
  


  return (
    <React.Fragment>
      <div className="flex flex-wrap items-center justify-between gap-1">
        <span>
          {article.origin === "local" ? "Creating New" : "Updating"} Article
          {article.id !== "" && (
            <Badge variant="secondary" className="ml-2" title="Article id">
              id : {article.id}
            </Badge>
          )}
        </span>
        <Button size="sm" onClick={onPreviewClick} disabled={article.title === "" || article.content.length === 0}>
          <Camera aria-hidden="true" className="size-4" />
          Preview
        </Button>
        <ConfirmationButton
          buttonText="Reset"
          confirmationClick={onResetClick}
          confirmationMessage="Are you sure want to reset?"
          iconComp={<RotateCw aria-hidden="true" className="size-4" />}
          disabled={article.title === "" || article.content.length === 0}
        />
      </div>
      <hr />
      <Input
        type="text"
        className="article-title-input text-2xl"
        id="Article Title"
        placeholder="This is a sample title"
        value={article.title}
        onChange={titleChanged}
        title="Article Title"
        required
      />
      <div className="my-2 flex flex-wrap items-center gap-2">
        <div className="flex flex-1 flex-wrap items-center gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger>
              <span>
                Select component <b>{selectedElement}</b> for Article
              </span>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="dropdown-preview">
              {availableComponents?.map((componentCode, index) => (
                <DropdownMenuItem
                  key={`key_${index}_${componentCode.replace(/[^A-Z0-9]/gi, "_")}`}
                  active={componentCode === selectedElement}
                  onSelect={() => setSelectedElement(componentCode)}
                >
                  {populateComponentFromCode(componentCode, sampleText)}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
          <Button size="sm" onClick={onAddElementClick}>
            <CirclePlus aria-hidden="true" className="size-4" />
            Add
          </Button>
        </div>
        <div className="flex flex-1 flex-wrap items-center justify-between gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger aria-label="Category">{article.categryId}</DropdownMenuTrigger>
            <DropdownMenuContent>
              {categories?.map((category, index) => (
                <DropdownMenuItem
                  key={`key_${index}_${category.replace(/[^A-Z0-9]/gi, "_")}`}
                  active={category === article.categryId}
                  onSelect={() => onCategorySelect(category)}
                >
                  {category}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
          <Check
            switch
            id="publichedCheckSwitch"
            label="Published"
            checked={article.published}
            onChange={publishStatusUpdated}
          />
          {/* Doesn't delete anything: saving puts the article on the admin's Purge list. */}
          <Check
            switch
            id="deleteCheckSwitch"
            label="Marked for deletion"
            checked={article.deleteFlag}
            onChange={deleteStatusUpdated}
          />
        </div>
      </div>
      <div className="edit-area border border-[#26f126]">
        <ArticleContainerEditor
          componentClicked={onComponentClick}
          containerJson={content}
          onReorder={onReorder}
        />
      </div>

      <SidePanelContainer
        onOpenChange={(open) => !open && setEditMode(false)}
        pageContent={
          editMode && (
            <EditPrompt
              onUpdate={onEditUpdate}
              onCancel={onEditCancel}
              onDelete={onDelete}
              component={editComponent}
            />
          )
        }
      />
    </React.Fragment>
  );
}
