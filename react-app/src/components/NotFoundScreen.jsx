import { Link } from "react-router";

function NotFoundScreen({ message }) {
  return (
    <section>
      <h2>Not found</h2>
      <p>{message}</p>
      <Link className="button" to="/">
        Go to the start
      </Link>
    </section>
  );
}

export default NotFoundScreen;