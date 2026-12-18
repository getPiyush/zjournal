import { SpinnerIcon } from "../ui/elements";

export const Spinner = () => {
  return (
    <div className="float-right mt-[70px] flex items-center bg-[#9fa3a7] p-2 text-white">
      <SpinnerIcon size="sm" label="" />
      &nbsp; <b>Getting content..</b>
    </div>
  );
};
