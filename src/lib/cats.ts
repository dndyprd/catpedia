export interface CatItem {
  id: number;
  name: string;
  confidence: number;
  breed: string;
  image: string;
  is_publish: boolean;
}

const rawCats: CatItem[] = [
  {
    id: 1,
    name: "Pussy",
    confidence: 78,
    breed: "Anggora",
    image: "https://images.alodokter.com/dk0z4ums3/image/upload/v1780876734/attached_image/kucing-maine-coon-kenali-ciri-risiko-penyakit-dan-cara-merawatnya.jpg",
    is_publish: true,
  },
  {
    id: 2,
    name: "Missy",
    confidence: 89,
    breed: "Persia",
    image: "https://ichef.bbci.co.uk/ace/ws/640/amz/worldservice/live/assets/images/2016/04/07/160407154231_kucing_624x700_afp.jpg.webp",
    is_publish: true,
  },
  {
    id: 3,
    name: "Pupus",
    confidence: 98,
    breed: "Siberian",
    image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRQtR_jTKptETecUo_XUnNv5qX4dEE408DXWCZra7Tf6mC0PLrQDmuQhFU&s=10",
    is_publish: true,
  },
  {
    id: 4,
    name: "Pussy",
    confidence: 78,
    breed: "Anggora",
    image: "https://images.alodokter.com/dk0z4ums3/image/upload/v1780876734/attached_image/kucing-maine-coon-kenali-ciri-risiko-penyakit-dan-cara-merawatnya.jpg",
    is_publish: true,
  },
  {
    id: 5,
    name: "Missy",
    confidence: 89,
    breed: "Persia",
    image: "https://ichef.bbci.co.uk/ace/ws/640/amz/worldservice/live/assets/images/2016/04/07/160407154231_kucing_624x700_afp.jpg.webp",
    is_publish: true,
  },
  {
    id: 6,
    name: "Pupus",
    confidence: 98,
    breed: "Siberian",
    image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRQtR_jTKptETecUo_XUnNv5qX4dEE408DXWCZra7Tf6mC0PLrQDmuQhFU&s=10",
    is_publish: true,
  },
  {
    id: 7,
    name: "Pussy",
    confidence: 78,
    breed: "Anggora",
    image: "https://images.alodokter.com/dk0z4ums3/image/upload/v1780876734/attached_image/kucing-maine-coon-kenali-ciri-risiko-penyakit-dan-cara-merawatnya.jpg",
    is_publish: true,
  },
  {
    id: 8,
    name: "Missy",
    confidence: 89,
    breed: "Persia",
    image: "https://ichef.bbci.co.uk/ace/ws/640/amz/worldservice/live/assets/images/2016/04/07/160407154231_kucing_624x700_afp.jpg.webp",
    is_publish: true,
  },
  {
    id: 9,
    name: "Pupus",
    confidence: 98,
    breed: "Siberian",
    image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRQtR_jTKptETecUo_XUnNv5qX4dEE408DXWCZra7Tf6mC0PLrQDmuQhFU&s=10",
    is_publish: true,
  },
  {
    id: 10,
    name: "Pupus",
    confidence: 98,
    breed: "Siberian",
    image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRQtR_jTKptETecUo_XUnNv5qX4dEE408DXWCZra7Tf6mC0PLrQDmuQhFU&s=10",
    is_publish: true,
  },
  {
    id: 11,
    name: "Pussy",
    confidence: 78,
    breed: "Anggora",
    image: "https://images.alodokter.com/dk0z4ums3/image/upload/v1780876734/attached_image/kucing-maine-coon-kenali-ciri-risiko-penyakit-dan-cara-merawatnya.jpg",
    is_publish: true,
  },
  {
    id: 12,
    name: "Missy",
    confidence: 89,
    breed: "Persia",
    image: "https://ichef.bbci.co.uk/ace/ws/640/amz/worldservice/live/assets/images/2016/04/07/160407154231_kucing_624x700_afp.jpg.webp",
    is_publish: true,
  },
  {
    id: 13,
    name: "Pupus",
    confidence: 98,
    breed: "Siberian",
    image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRQtR_jTKptETecUo_XUnNv5qX4dEE408DXWCZra7Tf6mC0PLrQDmuQhFU&s=10",
    is_publish: false,
  },
  {
    id: 14,
    name: "Pupus",
    confidence: 98,
    breed: "Siberian",
    image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRQtR_jTKptETecUo_XUnNv5qX4dEE408DXWCZra7Tf6mC0PLrQDmuQhFU&s=10",
    is_publish: true,
  },
  {
    id: 15,
    name: "Pussy",
    confidence: 78,
    breed: "Anggora",
    image: "https://images.alodokter.com/dk0z4ums3/image/upload/v1780876734/attached_image/kucing-maine-coon-kenali-ciri-risiko-penyakit-dan-cara-merawatnya.jpg",
    is_publish: true,
  },
  {
    id: 16,
    name: "Missy Anjay",
    confidence: 89,
    breed: "Persia",
    image: "https://ichef.bbci.co.uk/ace/ws/640/amz/worldservice/live/assets/images/2016/04/07/160407154231_kucing_624x700_afp.jpg.webp",
    is_publish: false,
  },
  {
    id: 17,
    name: "Pupus",
    confidence: 98,
    breed: "Siberian",
    image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRQtR_jTKptETecUo_XUnNv5qX4dEE408DXWCZra7Tf6mC0PLrQDmuQhFU&s=10",
    is_publish: true,
  },
  {
    id: 18,
    name: "Missy",
    confidence: 89,
    breed: "Persia",
    image: "https://ichef.bbci.co.uk/ace/ws/640/amz/worldservice/live/assets/images/2016/04/07/160407154231_kucing_624x700_afp.jpg.webp",
    is_publish: false,
  },
];

// Get all data (Admin page)
export const allCats: CatItem[] = rawCats;

// Get published data
export const cats: CatItem[] = rawCats.filter((cat) => cat.is_publish);

// Get Unique Breed From Input
export const breeds: string[] = Array.from(
  new Set(
    cats
      .map((cat) => cat.breed.trim().toLowerCase())
      .filter(Boolean)
  )
).sort((a, b) => a.localeCompare(b));