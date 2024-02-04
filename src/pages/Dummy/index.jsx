import { Box } from "@mui/material";
import { Link } from "react-router-dom";
import Meta from "../../components/Meta";
import { encryptData, decryptData } from "../../utils/crypto";
import { useEffect } from "react";

function Dummy() {
  useEffect(() => {
    const data = decryptData(`projects`);
    // console.log(data, "::");
    if (typeof data.current !== "string") {
      console.log(data, "<<");
    }
    encryptData(`projects`, {
      projects: data.projects,
      current: data.projects[0].id,
    });
  }, []);
  return (
    <Box>
      <Meta title="Dummy" />
      <h1>Dummy page</h1>
      <Link to="/">GO HOME</Link>
    </Box>
  );
}

export default Dummy;
