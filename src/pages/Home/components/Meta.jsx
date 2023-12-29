import PropTypes from "prop-types";
import { Helmet } from "react-helmet-async";

import { defaultMetaTags, title as appTitle } from "../../../config";

function Meta({
  description = defaultMetaTags.description,
  meta = [],
  title,
  image = defaultMetaTags.image,
}) {
  const pageTitle = `${appTitle}${title ? ` | ${title}` : ""}`;

  return (
    <Helmet
      title={title}
      meta={[
        {
          name: "description",
          content: description,
        },
        {
          property: "og:title",
          content: pageTitle,
        },
        {
          property: "og:description",
          content: description,
        },
        {
          property: "og:type",
          content: "website",
        },
        {
          property: "og:image",
          content: image,
        },
        {
          name: "twitter:card",
          content: "summary",
        },
        {
          name: "twitter:title",
          content: pageTitle,
        },
        {
          name: "twitter:description",
          content: description,
        },
      ].concat(meta)}
    />
  );
}

export default Meta;

Meta.propTypes = {
  description: PropTypes.string,
  meta: PropTypes.array,
  title: PropTypes.string,
  image: PropTypes.any,
};
