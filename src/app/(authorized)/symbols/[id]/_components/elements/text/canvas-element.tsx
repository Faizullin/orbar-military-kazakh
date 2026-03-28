import { useRef, useEffect, useState, useCallback, forwardRef } from "react";
import { Text } from "react-konva";
import { Html } from "react-konva-utils";
import type Konva from "konva";
import type { TextFields } from "../../canvas.types";
import type { CanvasElementProps } from "../_shared/element.types";
import { useEditor } from "../../editor-context";

type TFields = { _type: "text" } & TextFields;

// Textarea rendered inside the stage container via Html portal
const TextArea = ({
  textNode,
  onClose,
  onChange,
}: {
  textNode: Konva.Text;
  onClose: () => void;
  onChange: (text: string) => void;
}) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const textPosition = textNode.position();

    textarea.value = textNode.text();
    textarea.style.position = "absolute";
    textarea.style.top = `${textPosition.y}px`;
    textarea.style.left = `${textPosition.x}px`;
    textarea.style.width = `${textNode.width() - textNode.padding() * 2}px`;
    textarea.style.height = `${textNode.height() - textNode.padding() * 2 + 5}px`;
    textarea.style.fontSize = `${textNode.fontSize()}px`;
    textarea.style.fontFamily = textNode.fontFamily();
    textarea.style.fontStyle = textNode.fontStyle();
    textarea.style.textDecoration = textNode.textDecoration();
    textarea.style.textAlign = textNode.align();
    textarea.style.color = textNode.fill() as string;
    textarea.style.lineHeight = String(textNode.lineHeight());
    textarea.style.letterSpacing = `${textNode.letterSpacing()}px`;
    textarea.style.border = "1px dashed #94a3b8";
    textarea.style.borderRadius = "2px";
    textarea.style.padding = "0px";
    textarea.style.margin = "0px";
    textarea.style.overflow = "hidden";
    textarea.style.background = "transparent";
    textarea.style.outline = "none";
    textarea.style.resize = "none";
    textarea.style.transformOrigin = "left top";

    const rotation = textNode.rotation();
    textarea.style.transform = rotation ? `rotateZ(${rotation}deg)` : "";

    // Auto-size to content
    textarea.style.height = "auto";
    textarea.style.height = `${textarea.scrollHeight + 3}px`;

    textarea.focus();
    textarea.select();

    const handleOutsideClick = (e: MouseEvent) => {
      if (e.target !== textarea) {
        onChange(textarea.value);
        onClose();
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        onChange(textarea.value);
        onClose();
      }
      if (e.key === "Escape") {
        onClose();
      }
    };

    const handleInput = () => {
      const scale = textNode.getAbsoluteScale().x;
      textarea.style.width = `${textNode.width() * scale}px`;
      textarea.style.height = "auto";
      textarea.style.height = `${textarea.scrollHeight + textNode.fontSize()}px`;
    };

    textarea.addEventListener("keydown", handleKeyDown);
    textarea.addEventListener("input", handleInput);
    // Delay so the dblclick that opened this doesn't immediately close it
    setTimeout(() => {
      window.addEventListener("click", handleOutsideClick);
    });

    return () => {
      textarea.removeEventListener("keydown", handleKeyDown);
      textarea.removeEventListener("input", handleInput);
      window.removeEventListener("click", handleOutsideClick);
    };
  }, [textNode, onChange, onClose]);

  return (
    <textarea
      ref={textareaRef}
      style={{ minHeight: "1em", position: "absolute" }}
    />
  );
};

export const TextCanvasElement = forwardRef<Konva.Text, CanvasElementProps<TFields>>(
  ({ element, fields, isSelected, onSelect, onChange }, ref) => {
    const [isEditing, setIsEditing] = useState(false);
    const { transform, properties } = element;
    const { bringToFront, pushCurrentToHistory } = useEditor();

    const textWidth = transform.width ?? 200;

    const handleDblClick = useCallback(() => {
      if (properties?.locked) return;
      onSelect({ evt: { shiftKey: false } }); // Simulate event for selection
      setIsEditing(true);
    }, [properties?.locked, onSelect]);

    const handleTextChange = useCallback(
      (newText: string) => {
        onChange({ fields: { ...fields, text: newText } as any });
        pushCurrentToHistory();
      },
      [fields, onChange, pushCurrentToHistory],
    );

    const handleTransform = useCallback((e: Konva.KonvaEventObject<Event>) => {
      const node = e.target as Konva.Text;
      const scaleX = node.scaleX();
      const newWidth = node.width() * scaleX;
      node.setAttrs({ width: newWidth, scaleX: 1 });
      onChange({ transform: { ...transform, width: Math.max(30, newWidth) } });
    }, [transform, onChange]);

    const fontStyle = [
      fields.fontWeight === "bold" ? "bold" : "",
      fields.fontStyle === "italic" ? "italic" : "",
    ]
      .filter(Boolean)
      .join(" ") || "normal";

    const internalRef = useRef<Konva.Text>(null);
    const combinedRef = (node: Konva.Text | null) => {
        if (typeof ref === 'function') ref(node);
        else if (ref) ref.current = node;
        (internalRef as any).current = node;
    };

    return (
      <>
        <Text
          ref={combinedRef}
          draggable={!properties?.locked && !isEditing}
          x={transform.x}
          y={transform.y}
          width={textWidth}
          text={fields.text}
          fontSize={fields.fontSize}
          fontFamily={fields.fontFamily}
          fontStyle={fontStyle}
          textDecoration={fields.textDecoration}
          align={fields.textAlign}
          letterSpacing={fields.letterSpacing}
          lineHeight={fields.lineHeight}
          fill={fields.color}
          rotation={transform.rotation}
          visible={!isEditing}
          onClick={onSelect}
          onTap={onSelect}
          onDblClick={handleDblClick}
          onDblTap={handleDblClick}
          onTransform={handleTransform}
          onTransformEnd={() => {
              pushCurrentToHistory();
          }}
          onDragStart={() => {
            bringToFront(element.id);
          }}
          onDragEnd={(e) => {
            onChange({ transform: { ...transform, x: e.target.x(), y: e.target.y() } });
            pushCurrentToHistory();
          }}
        />
        {isEditing && internalRef.current && (
          <Html>
            <TextArea
              textNode={internalRef.current}
              onChange={handleTextChange}
              onClose={() => setIsEditing(false)}
            />
          </Html>
        )}
      </>
    );
  }
);

TextCanvasElement.displayName = "TextCanvasElement";
