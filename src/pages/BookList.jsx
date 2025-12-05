export default function BookList({ books, onSelect }) {
  if (!books.length) {
    return <p className="text-gray-500">No hay resultados</p>;
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

      {books.map((item) => (
        <div
          key={item.slug}
          className="border p-4 rounded cursor-pointer hover:bg-gray-50"
          onClick={() => onSelect(item)}
        >
          <div className="flex gap-4">
            <img
              src={item.cover}
              alt={item.book?.title}
              className="w-20 h-28 object-cover rounded"
            />

            <div>
              <h3 className="font-bold">{item.book?.title}</h3>
              <p className="text-sm text-gray-600">
                Autor: {item.book?.author?.name}
              </p>
              <p className="text-sm text-gray-500">
                {item.category?.name}
              </p>
            </div>
          </div>
        </div>
      ))}

    </div>
  );
}
